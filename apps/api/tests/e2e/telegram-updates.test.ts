import { randomInt } from "node:crypto";
import type { Update } from "grammy/types";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { buildApp } from "../../src/app.ts";
import { memberHash, webhookSecret } from "../../src/crypto.ts";
import { db } from "../../src/db.ts";
import type { Project } from "../../src/generated/prisma/client.ts";
import { telegramQueue } from "../../src/jobs/queues.ts";
import { startWorkers } from "../../src/jobs/workers.ts";
import { startFakeTelegram } from "../support/fake-telegram.ts";
import { createProject, FALLBACK_LINK } from "../support/project.ts";
import {
  botAsAdmin,
  botBecame,
  botRemoved,
  joined,
  joinRequest,
  left,
  personalLink,
} from "../support/telegram-updates.ts";

const app = await buildApp();
let telegram: Awaited<ReturnType<typeof startFakeTelegram>>;
let workers: ReturnType<typeof startWorkers>;

beforeAll(async () => {
  telegram = await startFakeTelegram();
  workers = startWorkers(app.log);
});
afterAll(async () => {
  await workers.close();
  await Promise.all([app.close(), telegram.close()]);
});

function post(project: Project, update: Update, secret = webhookSecret(project.id)) {
  return app.inject({
    method: "POST",
    url: `/webhooks/telegram/${project.id}`,
    headers: { "x-telegram-bot-api-secret-token": secret },
    payload: update,
  });
}

/** Delivers an update and waits until the queue is empty again. */
async function deliver(project: Project, update: Update) {
  expect((await post(project, update)).statusCode).toBe(200);
  await vi.waitFor(async () => {
    const counts = await telegramQueue.getJobCounts("waiting", "active", "delayed");
    expect(Object.values(counts).every((count) => count === 0)).toBe(true);
  }, 10_000);
}

async function clickedVisit(project: Project) {
  const visit = await db.visit.create({
    data: { projectId: project.id, landingUrl: "https://shop.example.com/", clickedAt: new Date() },
  });
  const url = `https://t.me/+${visit.id}`;
  await db.visit.update({ where: { id: visit.id }, data: { inviteLink: url } });
  return { id: visit.id, link: personalLink(url, visit.id) };
}

function joinOf(project: Project, userId: number) {
  return db.join.findUnique({
    where: {
      projectId_memberHash: { projectId: project.id, memberHash: memberHash(project.id, userId) },
    },
  });
}

const newUser = () => randomInt(1, 2 ** 40);

test("a join is matched to its visit, and a leave is recorded", async () => {
  const project = await createProject();
  const visit = await clickedVisit(project);
  const user = newUser();

  await deliver(project, joined(project, user, visit.link));
  expect(await joinOf(project, user)).toMatchObject({
    visitId: visit.id,
    joinedAt: expect.any(Date),
    leftAt: null,
  });

  await deliver(project, left(project, user));
  expect(await joinOf(project, user)).toMatchObject({ leftAt: expect.any(Date) });
});

test("the link name finds the visit when a double click replaced the saved link", async () => {
  const project = await createProject();
  const visit = await clickedVisit(project);
  const user = newUser();
  await deliver(project, joined(project, user, personalLink("https://t.me/+first", visit.id)));
  expect(await joinOf(project, user)).toMatchObject({ visitId: visit.id });
});

test("another project's link never matches", async () => {
  const [project, other] = await Promise.all([createProject(), createProject()]);
  const visit = await clickedVisit(other);
  const user = newUser();
  await deliver(project, joined(project, user, visit.link));
  expect(await joinOf(project, user)).toMatchObject({ visitId: null });
});

test("join requests through our links are approved, and only the first person gets the credit", async () => {
  const project = await createProject({ useJoinRequests: true });
  const visit = await clickedVisit(project);
  const [user, friend] = [newUser(), newUser()];

  await deliver(project, joinRequest(project, user, visit.link));
  expect(await joinOf(project, user)).toMatchObject({ visitId: visit.id, joinedAt: null });

  await deliver(project, joinRequest(project, friend, visit.link));
  expect(await joinOf(project, friend)).toMatchObject({ visitId: null });

  const approved = telegram.callsTo("approveChatJoinRequest").map((call) => call.params.user_id);
  expect(approved).toEqual(expect.arrayContaining([user, friend]));

  await deliver(project, joined(project, user));
  expect(await joinOf(project, user)).toMatchObject({
    visitId: visit.id,
    joinedAt: expect.any(Date),
  });
});

test("requests through the shared link are approved, others are left to the admins", async () => {
  const project = await createProject({ useJoinRequests: true });
  const [user, stranger] = [newUser(), newUser()];
  await deliver(project, joinRequest(project, user, personalLink(FALLBACK_LINK)));
  await deliver(project, joinRequest(project, stranger, personalLink("https://t.me/+private")));
  const approved = telegram.callsTo("approveChatJoinRequest").map((call) => call.params.user_id);
  expect(approved).toContain(user);
  expect(approved).not.toContain(stranger);
  expect(await joinOf(project, stranger)).toBeNull();
});

test("an approval that hits Telegram's rate limit is retried after the wait it asks for", async () => {
  const project = await createProject({ useJoinRequests: true });
  const visit = await clickedVisit(project);
  const user = newUser();
  telegram.rateLimitNext("approveChatJoinRequest", 1);
  const start = Date.now();
  await deliver(project, joinRequest(project, user, visit.link));
  const attempts = telegram
    .callsTo("approveChatJoinRequest")
    .filter((call) => call.params.user_id === user);
  expect(attempts).toHaveLength(2);
  expect(Date.now() - start).toBeGreaterThanOrEqual(1000);
});

test("adding the bot to a channel connects it, and removing the bot is noticed", async () => {
  const project = await createProject({
    channelId: null,
    fallbackInviteLink: null,
    botIsReady: false,
  });
  const channelId = -1_000_000_000_000 - randomInt(1, 2 ** 40);
  await deliver(project, botBecame(project, channelId, botAsAdmin));
  expect(await db.project.findUnique({ where: { id: project.id } })).toMatchObject({
    channelId: BigInt(channelId),
    channelTitle: "New channel",
    botIsReady: true,
    fallbackInviteLink: expect.stringContaining("https://t.me/"),
  });

  await deliver(project, botBecame(project, channelId, botRemoved));
  expect(await db.project.findUnique({ where: { id: project.id } })).toMatchObject({
    botIsReady: false,
  });
});

test("calls without the project's secret are refused", async () => {
  const project = await createProject();
  const response = await post(project, left(project, 1), webhookSecret("another project"));
  expect(response.statusCode).toBe(401);
});
