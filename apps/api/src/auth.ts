import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { fromNodeHeaders } from "better-auth/node";
import type { FastifyRequest } from "fastify";
import { db } from "./db.ts";
import { env } from "./env.ts";
import { AppError } from "./errors.ts";

export const auth = betterAuth({
  appName: "JoinSignal",
  // The browser reaches this through the dashboard's own address, so cookies belong to it.
  baseURL: env.WEB_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
  emailAndPassword: { enabled: true },
  rateLimit: {
    // Requests come through the dashboard's servers, so many people can share one IP.
    customRules: { "/sign-in/email": { window: 60, max: 20 } },
  },
  advanced: {
    ipAddress: { ipAddressHeaders: env.CLIENT_IP_HEADER ? [env.CLIENT_IP_HEADER] : [] },
  },
});

export async function requireUserId(request: FastifyRequest): Promise<string> {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
  if (!session) throw new AppError(401, "Sign in to continue");
  return session.user.id;
}
