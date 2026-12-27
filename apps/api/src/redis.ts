import { Redis } from "ioredis";
import { env } from "./env.ts";

/** BullMQ workers wait on this connection, so commands must not give up after a few retries. */
export const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
