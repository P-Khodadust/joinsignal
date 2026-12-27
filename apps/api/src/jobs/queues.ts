import { Queue } from "bullmq";
import type { Update } from "grammy/types";
import { redis } from "../redis.ts";

export type TelegramJob = { projectId: string; update: Update };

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
