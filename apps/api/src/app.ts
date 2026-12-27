import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyError } from "fastify";
import * as z from "zod";
import { clientIp } from "./client-ip.ts";
import { db } from "./db.ts";
import { env } from "./env.ts";
import { redis } from "./redis.ts";
import { goRoutes } from "./routes/go.ts";
import { snippetRoutes } from "./routes/snippet.ts";
import { telegramWebhookRoutes } from "./routes/telegram-webhook.ts";
import { visitRoutes } from "./routes/visits.ts";

export async function buildApp() {
  const app = Fastify({
    logger: {
      enabled: env.NODE_ENV !== "test",
      serializers: {
        // Query strings can hold click IDs, which don't belong in logs.
        req: (request) => ({ method: request.method, path: request.url.split("?")[0] }),
      },
    },
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof z.ZodError) {
      return reply.code(400).send({ error: z.prettifyError(error) });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    request.log.error(error);
    return reply.code(500).send({ error: "Something went wrong" });
  });

  app.get("/health", async () => {
    await Promise.all([db.$queryRaw`SELECT 1`, redis.ping()]);
    return { ok: true };
  });

  await app.register(async (visitors) => {
    await visitors.register(rateLimit, {
      max: 60,
      timeWindow: "1 minute",
      keyGenerator: clientIp,
    });
    await visitors.register(visitRoutes);
    await visitors.register(goRoutes);
  });
  await app.register(snippetRoutes);
  await app.register(telegramWebhookRoutes);

  return app;
}
