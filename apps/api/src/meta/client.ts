import * as z from "zod";
import { decrypt } from "../crypto.ts";
import { env } from "../env.ts";
import type { buildServerEvent } from "./payload.ts";

const TIMEOUT_MS = 15_000;

/** Meta's codes for "try again later": temporary faults and rate limits. */
const RETRYABLE_CODES = new Set([1, 2, 4, 17, 32, 341, 613]);

const errorSchema = z.object({
  error: z.object({
    message: z.string(),
    code: z.number().optional(),
    is_transient: z.boolean().optional(),
    error_user_msg: z.string().optional(),
  }),
});

type JsonValue = z.infer<ReturnType<typeof z.json>>;
export type MetaResult =
  | { outcome: "accepted"; response: JsonValue }
  | { outcome: "retry" | "rejected"; response: JsonValue; reason: string };

export async function sendToMeta(
  connection: { pixelId: string; metaTokenEncrypted: string },
  event: ReturnType<typeof buildServerEvent>,
  testEventCode?: string,
): Promise<MetaResult> {
  let status: number;
  let body: JsonValue;
  try {
    const response = await fetch(`${env.META_API_URL}/${connection.pixelId}/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        data: [event],
        test_event_code: testEventCode,
        // In the body rather than the URL, so it can't end up in a log.
        access_token: decrypt(connection.metaTokenEncrypted),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    status = response.status;
    body = z.json().parse(await response.json());
  } catch (error) {
    const reason = `No usable answer from Meta: ${error instanceof Error ? error.message : error}`;
    return { outcome: "retry", response: { error: { message: reason } }, reason };
  }
  return classifyResponse(status, body);
}

export function classifyResponse(status: number, response: JsonValue): MetaResult {
  if (status === 200) return { outcome: "accepted", response };

  const error = errorSchema.safeParse(response).data?.error;
  const reason = error?.error_user_msg ?? error?.message ?? `Meta answered with status ${status}`;
  const canRetry =
    status === 429 ||
    status >= 500 ||
    error?.is_transient === true ||
    (error?.code !== undefined && RETRYABLE_CODES.has(error.code));
  return { outcome: canRetry ? "retry" : "rejected", response, reason };
}
