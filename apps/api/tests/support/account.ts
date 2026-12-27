import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { expect } from "vitest";
import { env } from "../../src/env.ts";

/** Signs up through the real endpoint and returns a client that sends the session cookie. */
export async function signUp(app: FastifyInstance) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-up/email",
    headers: { origin: env.WEB_URL },
    payload: { name: "Owner", email: `${randomUUID()}@example.com`, password: "long-password" },
  });
  expect(response.statusCode).toBe(200);
  const cookie = response.cookies.map(({ name, value }) => `${name}=${value}`).join("; ");
  return (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: object) =>
    app.inject({ method, url, payload, headers: { cookie } });
}
