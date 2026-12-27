import type { FastifyRequest } from "fastify";
import { env } from "./env.ts";

export function clientIp(request: FastifyRequest): string {
  const forwarded = env.CLIENT_IP_HEADER && request.headers[env.CLIENT_IP_HEADER];
  return typeof forwarded === "string" ? forwarded : request.ip;
}
