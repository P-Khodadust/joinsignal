import { randomInt } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";
import { encrypt, memberHash } from "../../src/crypto.ts";
import { db } from "../../src/db.ts";
import type { Project } from "../../src/generated/prisma/client.ts";
import { metaQueue } from "../../src/jobs/queues.ts";
import { startWorkers } from "../../src/jobs/workers.ts";
import { queueUnsentConversions, sendConversion } from "../../src/meta/conversions.ts";
import { startFakeMeta } from "../support/fake-meta.ts";
import { startFakeTelegram } from "../support/fake-telegram.ts";
import { createProject, SITE } from "../support/project.ts";
import { deliver } from "../support/telegram-delivery.ts";
import { joined, left, personalLink } from "../support/telegram-updates.ts";

const app = await buildApp();
let telegram: Awaited<ReturnType<typeof startFakeTelegram>>;
let meta: Awaited<ReturnType<typeof startFakeMeta>>;
let workers: ReturnType<typeof startWorkers>;

beforeAll(async () => {
  [telegram, meta] = await Promise.all([startFakeTelegram(), startFakeMeta()]);
  workers = startWorkers(app.log);
});
afterAll(async () => {
  await workers.close();
  await Promise.all([app.close(), telegram.close(), meta.close()]);
});

function connectedProject() {
  return createProject({
    pixelId: String(randomInt(1, 2 ** 40)),
    metaTokenEncrypted: encrypt("meta-token"),
    eventName: "Subscribe",
  });
}

/** Lands from an ad, clicks the join button and returns the personal link. */
async function adClick(project: Project) {
  const landing = await app.inject({
    method: "POST",
    url: "/v1/visits",
    headers: { origin: SITE, "user-agent": "Test Browser" },
    payload: {
      project: project.id,
      url: `${SITE}/offer?fbclid=AbC&utm_campaign=spring`,
      fbp: "fb.1.1777636800000.123",
    },
  });
  const redirect = await app.inject(new URL(landing.json().joinUrl).pathname);
  return personalLink(redirect.headers.location as string);
}

function eventsOf(project: Project) {
  return db.conversionEvent.findMany({ where: { projectId: project.id } });
}

test("from ad click to an accepted Meta event, once per person", async () => {
  const project = await connectedProject();
  const user = randomInt(1, 2 ** 40);
  const link = await adClick(project);
  const joinedAt = new Date();
  await deliver(app, project, joined(project, user, link, joinedAt));

  const [event] = await eventsOf(project);
  expect(event).toMatchObject({
    status: "accepted",
    attempts: 1,
    acceptedAt: expect.any(Date),
    response: { events_received: 1 },
  });
  expect(meta.requestsFor(project.pixelId!)).toEqual([
    {
      pixelId: project.pixelId,
      body: {
        access_token: "meta-token",
        data: [
          {
            event_name: "Subscribe",
            event_time: Math.floor(joinedAt.getTime() / 1000),
            event_id: event?.id,
            event_source_url: `${SITE}/offer?fbclid=AbC&utm_campaign=spring`,
            action_source: "website",
            user_data: {
              external_id: [memberHash(project.id, user)],
              client_ip_address: "127.0.0.1",
              client_user_agent: "Test Browser",
              fbc: expect.stringMatching(/^fb\.1\.\d+\.AbC$/),
              fbp: "fb.1.1777636800000.123",
            },
          },
        ],
      },
    },
  ]);

  await deliver(app, project, left(project, user));
  await deliver(app, project, joined(project, user, link));
  expect(meta.requestsFor(project.pixelId!)).toHaveLength(1);
});

test("a join that didn't come from a visit is not reported", async () => {
  const project = await connectedProject();
  await deliver(app, project, joined(project, randomInt(1, 2 ** 40)));
  expect(await eventsOf(project)).toEqual([]);
});

test("a rejected event fails at once and keeps Meta's answer", async () => {
  const project = await connectedProject();
  const answer = { error: { message: "Invalid OAuth access token", code: 190 } };
  meta.answerNext(400, answer);
  await deliver(app, project, joined(project, 7, await adClick(project)));
  expect(await eventsOf(project)).toMatchObject([
    { status: "failed", attempts: 1, response: answer },
  ]);
});

test("a temporary error keeps the event queued, and the last attempt gives up", async () => {
  const project = await connectedProject();
  meta.answerNext(503, { error: { message: "Service unavailable" } });
  await deliver(app, project, joined(project, 8, await adClick(project)));
  const [event] = await eventsOf(project);
  expect(event).toMatchObject({ status: "pending", attempts: 1 });
  expect(await metaQueue.getJobState(event!.id)).toBe("delayed");

  meta.answerNext(503, { error: { message: "Service unavailable" } });
  await expect(sendConversion(event!.id, true)).rejects.toThrow("Service unavailable");
  expect(await eventsOf(project)).toMatchObject([{ status: "failed", attempts: 2 }]);
});

test("unsent events are queued again after Redis lost them", async () => {
  const project = await connectedProject();
  meta.answerNext(503, { error: { message: "Service unavailable" } });
  await deliver(app, project, joined(project, 9, await adClick(project)));
  const [event] = await eventsOf(project);
  await metaQueue.remove(event!.id);

  await queueUnsentConversions();
  await expect.poll(async () => (await eventsOf(project))[0]?.status).toBe("accepted");
});
