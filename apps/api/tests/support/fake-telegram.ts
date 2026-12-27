import Fastify from "fastify";
import { env } from "../../src/env.ts";

export type TelegramCall = { token: string; method: string; params: Record<string, unknown> };
type Answer = { status?: number; body: Record<string, unknown> };

/** Stands in for api.telegram.org: records calls and answers like Telegram does. */
export async function startFakeTelegram() {
  const server = Fastify();
  const calls: TelegramCall[] = [];
  const queued = new Map<string, Answer[]>();
  let links = 0;

  server.post<{ Params: { bot: string; method: string } }>("/:bot/:method", (request, reply) => {
    const { bot, method } = request.params;
    const params = (request.body ?? {}) as Record<string, unknown>;
    calls.push({ token: bot.replace(/^bot/, ""), method, params });

    const next = queued.get(method)?.shift();
    if (next) return reply.code(next.status ?? 200).send(next.body);
    if (method === "createChatInviteLink") {
      const result = { ...params, invite_link: `https://t.me/+personal${++links}-${params.name}` };
      return reply.send({ ok: true, result });
    }
    if (method === "getMe") {
      const id = Number(bot.replace(/^bot/, "").split(":")[0]);
      return reply.send({ ok: true, result: { id, is_bot: true, username: `bot_${id}` } });
    }
    if (method === "getWebhookInfo") return reply.send({ ok: true, result: { url: "" } });
    return reply.send({ ok: true, result: true });
  });

  env.TELEGRAM_API_URL = await server.listen({ host: "127.0.0.1", port: 0 });

  return {
    callsTo: (method: string) => calls.filter((call) => call.method === method),
    /** Makes the next call to this method return the given answer. */
    answerNext(method: string, answer: Answer) {
      queued.set(method, [...(queued.get(method) ?? []), answer]);
    },
    rateLimitNext(method: string, retryAfter: number) {
      this.answerNext(method, {
        status: 429,
        body: {
          ok: false,
          error_code: 429,
          description: `Too Many Requests: retry after ${retryAfter}`,
          parameters: { retry_after: retryAfter },
        },
      });
    },
    close: () => server.close(),
  };
}
