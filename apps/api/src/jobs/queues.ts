import { Queue } from "bullmq";
import type { Update } from "grammy/types";
import { redis } from "../redis.ts";

export type TelegramJob = { projectId: string; update: Update };
export type MetaJob = { eventId: string };

const DAY_SECONDS = 24 * 60 * 60;

export const telegramQueue = new Queue<TelegramJob>("telegram", {
  connection: redis,
  defaultJobOptions: {
    attempts: 8,
    backoff: { type: "telegram" },
    // Updates hold Telegram user IDs, so they go as soon as they are handled.
    removeOnComplete: true,
    removeOnFail: { age: DAY_SECONDS },
  },
});

export const metaQueue = new Queue<MetaJob>("meta", {
  connection: redis,
  defaultJobOptions: {
    // Spread over about 8 hours. Meta takes events up to 7 days old.
    attempts: 10,
    backoff: { type: "exponential", delay: 30_000, jitter: 0.5 },
    // The outcome is saved in Postgres. A leftover job would block sending the event again.
    removeOnComplete: true,
    removeOnFail: true,
  },
});

export const upkeepQueue = new Queue("upkeep", {
  connection: redis,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: "exponential", delay: 60_000 },
    removeOnComplete: true,
    removeOnFail: true,
  },
});

/** Once now, then every night. */
export async function scheduleUpkeep() {
  await upkeepQueue.add("startup", {});
  await upkeepQueue.upsertJobScheduler("nightly", { pattern: "0 0 3 * * *", tz: "UTC" });
}
