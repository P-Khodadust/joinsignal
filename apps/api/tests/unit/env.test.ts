import { expect, test } from "vitest";
import { parseEnv } from "../../src/env.ts";

const valid = {
  DATABASE_URL: "postgresql://localhost/joinsignal",
  REDIS_URL: "redis://localhost:6379",
  API_URL: "https://api.example.com/",
  WEB_URL: "https://example.com",
  BETTER_AUTH_SECRET: "x".repeat(32),
  ENCRYPTION_KEY: Buffer.alloc(32).toString("base64"),
};

test("origins lose their trailing slash", () => {
  expect(parseEnv(valid).API_URL).toBe("https://api.example.com");
});

test("a blank value counts as missing", () => {
  expect(() => parseEnv({ ...valid, ENCRYPTION_KEY: "" })).toThrow("ENCRYPTION_KEY");
});

test("a key of the wrong length is refused", () => {
  expect(() => parseEnv({ ...valid, ENCRYPTION_KEY: "c2hvcnQ=" })).toThrow("openssl rand");
});
