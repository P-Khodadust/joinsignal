import { DEMO_PROJECT_ID } from "@joinsignal/contract";
import { buildApp } from "./app.ts";
import { db } from "./db.ts";
import { seedDemo } from "./demo/seed.ts";
import { env } from "./env.ts";
import { scheduleUpkeep } from "./jobs/queues.ts";
import { startWorkers } from "./jobs/workers.ts";
import { redis } from "./redis.ts";

const app = await buildApp();
// Later refreshes run in the background, but the first visitor must find a sample project.
if (env.SEED_DEMO && !(await db.project.findUnique({ where: { id: DEMO_PROJECT_ID } }))) {
  await seedDemo();
}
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
