import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/support/database.ts",
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://joinsignal:joinsignal@localhost:5434/joinsignal_test",
      // Database 1 keeps test jobs away from the development queue.
      REDIS_URL: process.env.TEST_REDIS_URL ?? "redis://localhost:6380/1",
      API_URL: "http://localhost:4000",
      WEB_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
      ENCRYPTION_KEY: Buffer.alloc(32, "test").toString("base64"),
    },
  },
});
