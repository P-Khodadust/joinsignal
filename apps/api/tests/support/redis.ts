import { Redis } from "ioredis";

// Each test process gets its own Redis database, so their workers don't take each other's jobs.
// Database 0 belongs to development.
const url = new URL(process.env.TEST_REDIS_URL ?? "redis://localhost:6380");
url.pathname = `/${process.env.VITEST_POOL_ID}`;
process.env.REDIS_URL = url.href;

const redis = new Redis(url.href);
await redis.flushdb();
redis.disconnect();
