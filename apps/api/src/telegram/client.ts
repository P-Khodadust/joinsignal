import { Api } from "grammy";
import { decrypt } from "../crypto.ts";
import { env } from "../env.ts";

export function telegramApi(token: string, timeoutSeconds = 10): Api {
  return new Api(token, { apiRoot: env.TELEGRAM_API_URL, timeoutSeconds });
}

export function projectBot(
  project: { botTokenEncrypted: string | null },
  timeoutSeconds?: number,
): Api | undefined {
  if (!project.botTokenEncrypted) return undefined;
  return telegramApi(decrypt(project.botTokenEncrypted), timeoutSeconds);
}
