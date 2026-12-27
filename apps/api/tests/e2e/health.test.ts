import { afterAll, expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";

const app = await buildApp();
afterAll(() => app.close());

test("health reports ok when Postgres and Redis answer", async () => {
  const response = await app.inject("/health");
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ ok: true });
});
