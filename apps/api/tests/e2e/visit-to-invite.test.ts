import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";
import { db } from "../../src/db.ts";
import { startFakeTelegram } from "../support/fake-telegram.ts";
import { createProject, FALLBACK_LINK, SITE } from "../support/project.ts";

const app = await buildApp();
let telegram: Awaited<ReturnType<typeof startFakeTelegram>>;

beforeAll(async () => {
  telegram = await startFakeTelegram();
});
afterAll(async () => {
  await Promise.all([app.close(), telegram.close()]);
});

async function land(project: string, query = "", origin = SITE) {
  return app.inject({
    method: "POST",
    url: "/v1/visits",
    headers: { origin, "user-agent": "Test Browser" },
    payload: { project, url: `${SITE}/offer${query}` },
  });
}

async function click(joinUrl: string) {
  const { pathname, search } = new URL(joinUrl);
  return app.inject(pathname + search);
}

test("an ad click becomes a visit, and the join button a personal single-use link", async () => {
  const project = await createProject();
  const landing = await land(project.id, "?fbclid=AbC&utm_source=facebook&utm_campaign=spring");
  expect(landing.statusCode).toBe(201);
  expect(landing.headers["access-control-allow-origin"]).toBe(SITE);

  const before = await db.visit.findFirstOrThrow({ where: { projectId: project.id } });
  expect(before).toMatchObject({
    utmSource: "facebook",
    utmCampaign: "spring",
    userAgent: "Test Browser",
    ip: "127.0.0.1",
    clickedAt: null,
  });
  expect(before.fbc).toMatch(/^fb\.1\.\d{13}\.AbC$/);

  const { joinUrl } = landing.json();
  const redirect = await click(`${joinUrl}?fbp=fb.1.1600000000000.123`);
  const after = await db.visit.findUniqueOrThrow({ where: { id: before.id } });
  expect(redirect.statusCode).toBe(302);
  expect(redirect.headers.location).toBe(after.inviteLink);
  expect(after.clickedAt).not.toBeNull();
  expect(after.fbp).toBe("fb.1.1600000000000.123");

  const [call] = telegram.callsTo("createChatInviteLink").slice(-1);
  expect(call?.params).toEqual({
    chat_id: Number(project.channelId),
    name: before.id,
    member_limit: 1,
  });

  // A second click reuses the link instead of asking Telegram again.
  const callsSoFar = telegram.callsTo("createChatInviteLink").length;
  expect((await click(joinUrl)).headers.location).toBe(after.inviteLink);
  expect(telegram.callsTo("createChatInviteLink")).toHaveLength(callsSoFar);
});

test("projects that approve members get join-request links", async () => {
  const project = await createProject({ useJoinRequests: true });
  await click((await land(project.id)).json().joinUrl);
  const [call] = telegram.callsTo("createChatInviteLink").slice(-1);
  expect(call?.params).toMatchObject({ creates_join_request: true });
  expect(call?.params).not.toHaveProperty("member_limit");
});

test("when Telegram rate-limits us, the visitor still gets into the channel", async () => {
  const project = await createProject();
  const { joinUrl } = (await land(project.id)).json();
  telegram.rateLimitNext("createChatInviteLink", 30);
  expect((await click(joinUrl)).headers.location).toBe(FALLBACK_LINK);
  const visit = await db.visit.findFirstOrThrow({ where: { projectId: project.id } });
  expect(visit.clickedAt).not.toBeNull();
  expect(visit.inviteLink).toBeNull();
});

test("websites that aren't on the project's list are refused", async () => {
  const project = await createProject();
  const response = await land(project.id, "", "https://elsewhere.example");
  expect(response.statusCode).toBe(403);
  expect(await db.visit.count({ where: { projectId: project.id } })).toBe(0);
});

test("link previews don't count as clicks", async () => {
  const project = await createProject();
  const { joinUrl } = (await land(project.id)).json();
  const response = await app.inject({ method: "HEAD", url: new URL(joinUrl).pathname });
  expect(response.statusCode).toBe(404);
  const visit = await db.visit.findFirstOrThrow({ where: { projectId: project.id } });
  expect(visit.clickedAt).toBeNull();
});

test("bad input gets a readable 400", async () => {
  const response = await app.inject({
    method: "POST",
    url: "/v1/visits",
    headers: { origin: SITE },
    payload: { project: "nope", url: "javascript:alert(1)" },
  });
  expect(response.statusCode).toBe(400);
  expect(response.json().error).toContain("data-joinsignal");
});
