import { buildApp } from "./app.ts";
import { db } from "./db.ts";
import { env } from "./env.ts";
import { redis } from "./redis.ts";

const app = await buildApp();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.$disconnect();
    redis.disconnect();
  });
}

await app.listen({ host: "0.0.0.0", port: env.PORT });
