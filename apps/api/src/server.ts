import { buildApp } from "./app.ts";
import { db } from "./db.ts";
import { env } from "./env.ts";
import { scheduleUpkeep } from "./jobs/queues.ts";
import { startWorkers } from "./jobs/workers.ts";
import { redis } from "./redis.ts";

const app = await buildApp();
const workers = startWorkers(app.log);
await scheduleUpkeep();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await workers.close();
    await db.$disconnect();
    redis.disconnect();
  });
}

await app.listen({ host: "0.0.0.0", port: env.PORT });
