import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/support/database.ts",
    setupFiles: "tests/support/redis.ts",
    maxWorkers: 4,
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://joinsignal:joinsignal@localhost:5434/joinsignal_test",
      API_URL: "http://localhost:4000",
      WEB_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
      ENCRYPTION_KEY: Buffer.alloc(32, "test").toString("base64"),
    },
  },
});
