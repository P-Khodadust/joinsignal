import type { FastifyInstance } from "fastify";
import type { Update } from "grammy/types";
import { expect, vi } from "vitest";
import { webhookSecret } from "../../src/crypto.ts";
import type { Project } from "../../src/generated/prisma/client.ts";
import { metaQueue, telegramQueue } from "../../src/jobs/queues.ts";

export function postUpdate(
  app: FastifyInstance,
  project: Project,
  update: Update,
  secret = webhookSecret(project.id),
) {
  return app.inject({
    method: "POST",
    url: `/webhooks/telegram/${project.id}`,
    headers: { "x-telegram-bot-api-secret-token": secret },
    payload: update,
  });
}

/** Delivers an update and waits until no job is running or due. */
export async function deliver(app: FastifyInstance, project: Project, update: Update) {
  expect((await postUpdate(app, project, update)).statusCode).toBe(200);
  await vi.waitFor(async () => {
    const [telegram, meta] = await Promise.all([
      telegramQueue.getJobCounts("waiting", "active", "delayed"),
      metaQueue.getJobCounts("waiting", "active"),
    ]);
    const open = [...Object.values(telegram), ...Object.values(meta)];
    expect(open.every((count) => count === 0)).toBe(true);
  }, 10_000);
}
