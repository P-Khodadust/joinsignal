import Fastify from "fastify";
import { db } from "./db.ts";
import { env } from "./env.ts";
import { redis } from "./redis.ts";

export function buildApp() {
  const app = Fastify({ logger: env.NODE_ENV !== "test" });

  app.get("/health", async () => {
    await Promise.all([db.$queryRaw`SELECT 1`, redis.ping()]);
    return { ok: true };
  });

  return app;
}
