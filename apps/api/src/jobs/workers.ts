import { Worker } from "bullmq";
import type { FastifyBaseLogger } from "fastify";
import { GrammyError } from "grammy";
import { sendConversion } from "../meta/conversions.ts";
import { redis } from "../redis.ts";
import { handleUpdate } from "../telegram/handle-update.ts";
import type { MetaJob, TelegramJob } from "./queues.ts";
import { runUpkeep } from "./upkeep.ts";

/** Waits as long as Telegram asks after a rate limit, otherwise 2, 4, 8... seconds. */
export function telegramRetryDelay(attemptsMade: number, error?: Error): number {
  const retryAfter = error instanceof GrammyError ? error.parameters.retry_after : undefined;
  return (retryAfter ?? 2 ** attemptsMade) * 1000;
}

export function startWorkers(log: FastifyBaseLogger) {
  const telegram = new Worker<TelegramJob>(
    "telegram",
    ({ data }) => handleUpdate(data.projectId, data.update),
    {
      connection: redis,
      concurrency: 10,
      settings: {
        backoffStrategy: (attemptsMade, _type, error) => telegramRetryDelay(attemptsMade, error),
      },
    },
  );

  const meta = new Worker<MetaJob>(
    "meta",
    (job) => sendConversion(job.data.eventId, job.attemptsMade + 1 >= (job.opts.attempts ?? 1)),
    { connection: redis, concurrency: 10 },
  );

  const upkeep = new Worker("upkeep", runUpkeep, { connection: redis });

  const workers = [telegram, meta, upkeep];
  for (const worker of workers) {
    worker.on("failed", (job, error) => {
      log.warn({ err: error, queue: worker.name, attempt: job?.attemptsMade }, "Job failed");
    });
    worker.on("error", (error) => log.error({ err: error, queue: worker.name }, "Worker error"));
  }

  return { close: () => Promise.all(workers.map((worker) => worker.close())) };
}
