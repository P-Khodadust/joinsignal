import type { FastifyInstance } from "fastify";
import type { Update } from "grammy/types";
import * as z from "zod";
import { isWebhookSecret } from "../crypto.ts";
import { telegramQueue } from "../jobs/queues.ts";

const params = z.object({ projectId: z.uuid() });

/** Queues the update and answers at once, so Telegram never waits for our work. */
export async function telegramWebhookRoutes(app: FastifyInstance) {
  app.post("/webhooks/telegram/:projectId", async (request, reply) => {
    const { projectId } = params.parse(request.params);
    if (!isWebhookSecret(projectId, request.headers["x-telegram-bot-api-secret-token"])) {
      return reply.code(401).send({ error: "Wrong webhook secret" });
    }
    await telegramQueue.add("update", { projectId, update: request.body as Update });
    return { ok: true };
  });
}
