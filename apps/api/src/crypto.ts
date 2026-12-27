import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { env } from "./env.ts";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function encrypt(plain: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, env.ENCRYPTION_KEY, iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function decrypt(encrypted: string): string {
  const bytes = Buffer.from(encrypted, "base64");
  const decipher = createDecipheriv(ALGORITHM, env.ENCRYPTION_KEY, bytes.subarray(0, IV_BYTES), {
    authTagLength: TAG_BYTES,
  });
  decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  const body = bytes.subarray(IV_BYTES + TAG_BYTES);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

function keyedHash(purpose: string, ...parts: string[]): string {
  return createHmac("sha256", env.ENCRYPTION_KEY)
    .update([purpose, ...parts].join(":"))
    .digest("hex");
}

/** Identifies a channel member. A plain hash could be reversed by trying every Telegram ID. */
export function memberHash(projectId: string, telegramUserId: number): string {
  return keyedHash("member", projectId, String(telegramUserId));
}

/** The secret Telegram sends back with every webhook call for this project. */
export function webhookSecret(projectId: string): string {
  return keyedHash("telegram-webhook", projectId);
}

export function isWebhookSecret(projectId: string, received: unknown): boolean {
  const expected = Buffer.from(webhookSecret(projectId));
  const actual = Buffer.from(typeof received === "string" ? received : "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
