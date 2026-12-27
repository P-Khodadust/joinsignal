import { randomInt } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";
import { webhookSecret } from "../../src/crypto.ts";
import { db } from "../../src/db.ts";
import { metaQueue } from "../../src/jobs/queues.ts";
import { signUp } from "../support/account.ts";
import { startFakeMeta } from "../support/fake-meta.ts";
import { startFakeTelegram } from "../support/fake-telegram.ts";

const app = await buildApp();
let telegram: Awaited<ReturnType<typeof startFakeTelegram>>;
let meta: Awaited<ReturnType<typeof startFakeMeta>>;
let owner: Awaited<ReturnType<typeof signUp>>;

beforeAll(async () => {
  [telegram, meta] = await Promise.all([startFakeTelegram(), startFakeMeta()]);
  owner = await signUp(app);
});
afterAll(async () => {
  await Promise.all([app.close(), telegram.close(), meta.close()]);
});

const newToken = () => `${randomInt(1, 2 ** 40)}:${"x".repeat(35)}`;
const metaConnection = () => ({
  pixelId: String(randomInt(10_000, 2 ** 40)),
  accessToken: "EAAB-access-token-from-meta",
});

async function createProject(client = owner) {
  const response = await client("POST", "/api/projects", { name: "Söme Shop!", website: "Shop.example.com/page" });
  expect(response.statusCode).toBe(201);
  return response.json();
}

test("a new project is ready to embed", async () => {
  const project = await createProject();
  expect(project).toMatchObject({
    website: {
      allowedOrigins: ["https://shop.example.com"],
      snippet: `<script async src="http://localhost:4000/s.js" data-joinsignal="${project.id}"></script>`,
      joinLink: null,
      hasVisits: false,
    },
    telegram: { botUsername: null, isReady: false },
    meta: { pixelId: null, hasAccessToken: false, eventName: "Lead" },
  });
  expect(project.landing.slug).toMatch(/^s-me-shop-[0-9a-f]{6}$/);
});

test("strangers can neither read nor change a project", async () => {
  const project = await createProject();
  const stranger = await signUp(app);
  const url = `/api/projects/${project.id}`;
  for (const response of await Promise.all([
    stranger("GET", url),
    stranger("GET", `${url}/report`),
    stranger("GET", `${url}/activity`),
    stranger("PATCH", url, { name: "Mine now" }),
    stranger("PUT", `${url}/bot`, { token: newToken() }),
    stranger("PUT", `${url}/meta`, metaConnection()),
    stranger("POST", `${url}/test-event`, { testEventCode: "TEST1" }),
    stranger("DELETE", url),
  ])) {
    expect(response.statusCode).toBe(404);
  }
  // The dashboard sends these visitors to the sign-in page.
  expect((await app.inject(url)).statusCode).toBe(401);
  expect((await app.inject("/api/projects")).statusCode).toBe(401);
  expect((await app.inject({ method: "DELETE", url })).statusCode).toBe(401);
});

test("connecting a bot sets its webhook and never shows the token again", async () => {
  const project = await createProject();
  const token = newToken();
  const response = await owner("PUT", `/api/projects/${project.id}/bot`, { token });
  expect(response.statusCode).toBe(200);
  expect(response.body).not.toContain(token);
  expect(telegram.callsTo("setWebhook").at(-1)).toEqual({
    token,
    method: "setWebhook",
    params: {
      url: `http://localhost:4000/webhooks/telegram/${project.id}`,
      secret_token: webhookSecret(project.id),
      allowed_updates: ["chat_member", "chat_join_request", "my_chat_member"],
    },
  });
  const saved = await db.project.findUniqueOrThrow({ where: { id: project.id } });
  expect(saved.botTokenEncrypted).not.toContain(token);

  const second = await createProject();
  const reused = await owner("PUT", `/api/projects/${second.id}/bot`, { token });
  expect(reused.statusCode).toBe(409);
});

test("a bot that serves another service is left alone", async () => {
  const project = await createProject();
  telegram.answerNext("getWebhookInfo", {
    body: { ok: true, result: { url: "https://other.example/hook" } },
  });
  const token = newToken();
  const response = await owner("PUT", `/api/projects/${project.id}/bot`, { token });
  expect(response.statusCode).toBe(409);
  expect(telegram.callsTo("setWebhook").some((call) => call.token === token)).toBe(false);
});

test("Telegram's refusals are explained", async () => {
  const project = await createProject();
  telegram.answerNext("getMe", {
    status: 401,
    body: { ok: false, error_code: 401, description: "Unauthorized" },
  });
  const response = await owner("PUT", `/api/projects/${project.id}/bot`, { token: newToken() });
  expect(response.statusCode).toBe(400);
  expect(response.json().error).toContain("BotFather");
});

test("switching to join requests replaces the shared link", async () => {
  const project = await createProject();
  await owner("PUT", `/api/projects/${project.id}/bot`, { token: newToken() });
  await db.project.update({
    where: { id: project.id },
    data: { channelId: -1001, fallbackInviteLink: "https://t.me/+old" },
  });
  const response = await owner("PATCH", `/api/projects/${project.id}`, { useJoinRequests: true });
  expect(response.json().telegram.useJoinRequests).toBe(true);
  expect(response.json().website.joinLink).toMatch(/^https:\/\/t\.me\/\+personal\d+.*#joinsignal$/);
  expect(telegram.callsTo("createChatInviteLink").at(-1)?.params).toMatchObject({
    creates_join_request: true,
  });
});

test("settings are validated, and landing page addresses are unique", async () => {
  const [first, second] = [await createProject(), await createProject()];
  const patch = (body: object) => owner("PATCH", `/api/projects/${second.id}`, body);
  expect((await patch({ slug: first.landing.slug })).statusCode).toBe(409);
  expect((await patch({ slug: "No Spaces" })).statusCode).toBe(400);
  expect((await patch({ retentionDays: 1 })).statusCode).toBe(400);
  expect((await patch({ landingHeadline: "Join us" })).json().landing.headline).toBe("Join us");
  const landing = await app.inject(`/api/landing/${second.landing.slug}`);
  expect(landing.json()).toMatchObject({ projectId: second.id, headline: "Join us" });
});

test("the test event reports Meta's answer", async () => {
  const project = await createProject();
  const url = `/api/projects/${project.id}`;
  expect((await owner("POST", `${url}/test-event`, { testEventCode: "TEST1" })).statusCode).toBe(409);

  const connection = metaConnection();
  await owner("PUT", `${url}/meta`, connection);
  const accepted = await owner("POST", `${url}/test-event`, { testEventCode: "TEST1" });
  expect(accepted.json()).toMatchObject({ accepted: true });
  expect(meta.requestsFor(connection.pixelId)[0]?.body).toMatchObject({
    test_event_code: "TEST1",
    access_token: connection.accessToken,
  });

  meta.answerNext(400, { error: { message: "Invalid parameter", code: 100 } });
  const refused = await owner("POST", `${url}/test-event`, { testEventCode: "TEST1" });
  expect(refused.json()).toEqual({ accepted: false, message: "Invalid parameter" });

  const activity = (await owner("GET", `${url}/activity`)).json();
  expect(activity).toMatchObject([
    { type: "event_failed", isTest: true },
    { type: "event_accepted", isTest: true },
  ]);
});

test("a new access token gives recent failed events another chance", async () => {
  const project = await createProject();
  const failedEvent = async (joinedAt: Date) => {
    const join = await db.join.create({
      data: { projectId: project.id, memberHash: joinedAt.toISOString(), joinedAt },
    });
    return db.conversionEvent.create({
      data: { projectId: project.id, joinId: join.id, eventName: "Lead", status: "failed" },
    });
  };
  const recent = await failedEvent(new Date());
  const tooOld = await failedEvent(new Date(Date.now() - 8 * 24 * 60 * 60 * 1000));

  await owner("PUT", `/api/projects/${project.id}/meta`, metaConnection());
  expect(await metaQueue.getJobState(recent.id)).toBe("waiting");
  expect(await db.conversionEvent.findUnique({ where: { id: tooOld.id } })).toMatchObject({
    status: "failed",
  });
});

test("deleting a project removes its data and frees the bot", async () => {
  const project = await createProject();
  const token = newToken();
  await owner("PUT", `/api/projects/${project.id}/bot`, { token });
  await db.visit.create({ data: { projectId: project.id, landingUrl: "https://a.com" } });
  expect((await owner("DELETE", `/api/projects/${project.id}`)).statusCode).toBe(204);
  expect(await db.visit.count({ where: { projectId: project.id } })).toBe(0);
  expect(telegram.callsTo("deleteWebhook").at(-1)?.token).toBe(token);
});
