import * as z from "zod";

const origin = z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin);

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  API_URL: origin,
  WEB_URL: origin,
  /** Set only behind a proxy that overwrites this header. Otherwise visitors could fake their IP. */
  CLIENT_IP_HEADER: z.string().toLowerCase().optional(),
  SEED_DEMO: z.stringbool().default(false),
  TELEGRAM_API_URL: z.url().default("https://api.telegram.org"),
  META_API_URL: z.url().default("https://graph.facebook.com/v27.0"),
  BETTER_AUTH_SECRET: z.string().min(32, "Generate one with: openssl rand -base64 32"),
  ENCRYPTION_KEY: z
    .string()
    .transform((value) => Buffer.from(value, "base64"))
    .refine((key) => key.length === 32, "Generate one with: openssl rand -base64 32"),
});

export function parseEnv(source: Record<string, string | undefined>) {
  // A copied .env.example leaves values as "", which means "not set".
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(present);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
