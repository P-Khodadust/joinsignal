import { buildApp } from "./app.ts";
import { db } from "./db.ts";
import { env } from "./env.ts";
import { startWorkers } from "./jobs/workers.ts";
import { queueUnsentConversions } from "./meta/conversions.ts";
import { redis } from "./redis.ts";

const app = await buildApp();
const workers = startWorkers(app.log);
await queueUnsentConversions();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await workers.close();
    await db.$disconnect();
    redis.disconnect();
  });
}

await app.listen({ host: "0.0.0.0", port: env.PORT });
