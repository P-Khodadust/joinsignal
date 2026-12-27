import { GrammyError, HttpError } from "grammy";
import { decrypt, encrypt, webhookSecret } from "../crypto.ts";
import { db } from "../db.ts";
import { env } from "../env.ts";
import { AppError } from "../errors.ts";
import type { Project } from "../generated/prisma/client.ts";
import { telegramApi } from "./client.ts";
import { ALLOWED_UPDATES } from "./handle-update.ts";

const NO_BOT = {
  botId: null,
  botUsername: null,
  botTokenEncrypted: null,
  botIsReady: false,
  channelId: null,
  channelTitle: null,
  fallbackInviteLink: null,
};

export async function connectBot(project: Project, token: string): Promise<Project> {
  const api = telegramApi(token);
  const url = `${env.API_URL}/webhooks/telegram/${project.id}`;

  const [bot, webhook] = await explainTelegramErrors(() =>
    Promise.all([api.getMe(), api.getWebhookInfo()]),
  );
  // Taking over the webhook would silently break whatever uses this bot today.
  if (webhook.url && webhook.url !== url) {
    throw new AppError(409, "This bot already works for another service. Create a new one for JoinSignal");
  }
  const botId = BigInt(bot.id);
  const usedBy = await db.project.findUnique({ where: { botId } });
  if (usedBy && usedBy.id !== project.id) {
    throw new AppError(409, "This bot is already connected to another JoinSignal project");
  }

  await explainTelegramErrors(() =>
    api.setWebhook(url, {
      secret_token: webhookSecret(project.id),
      allowed_updates: [...ALLOWED_UPDATES],
    }),
  );
  if (project.botTokenEncrypted && project.botId !== botId) await releaseBot(project);

  return db.project.update({
    where: { id: project.id },
    data: {
      // A new token for the same bot keeps the channel it already runs in.
      ...(project.botId === botId ? {} : NO_BOT),
      botId,
      botUsername: bot.username,
      botTokenEncrypted: encrypt(token),
    },
  });
}

export async function disconnectBot(project: Project): Promise<Project> {
  await releaseBot(project);
  return db.project.update({ where: { id: project.id }, data: NO_BOT });
}

/** The token may be revoked already, so failing to say goodbye is fine. */
export async function releaseBot(project: Project): Promise<void> {
  if (!project.botTokenEncrypted) return;
  await telegramApi(decrypt(project.botTokenEncrypted))
    .deleteWebhook()
    .catch(() => undefined);
}

export async function explainTelegramErrors<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof GrammyError && error.error_code === 401) {
      throw new AppError(400, "Telegram doesn't know this token. Copy it again from BotFather");
    }
    if (error instanceof GrammyError) {
      throw new AppError(502, `Telegram refused: ${error.description}`);
    }
    if (error instanceof HttpError) throw new AppError(502, "Couldn't reach Telegram. Try again");
    throw error;
  }
}
