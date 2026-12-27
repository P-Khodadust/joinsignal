import Fastify from "fastify";
import { env } from "../../src/env.ts";

type MetaRequest = {
  pixelId: string;
  body: { data: Record<string, unknown>[]; access_token: string; test_event_code?: string };
};

/** Stands in for graph.facebook.com: records events and accepts them unless told otherwise. */
export async function startFakeMeta() {
  const server = Fastify();
  const requests: MetaRequest[] = [];
  const queued: { status: number; body: unknown }[] = [];

  server.post<{ Params: { pixelId: string }; Body: MetaRequest["body"] }>(
    "/:pixelId/events",
    (request, reply) => {
      requests.push({ pixelId: request.params.pixelId, body: request.body });
      const next = queued.shift();
      if (next) return reply.code(next.status).send(next.body);
      return reply.send({ events_received: 1, messages: [], fbtrace_id: "trace" });
    },
  );

  env.META_API_URL = await server.listen({ host: "127.0.0.1", port: 0 });

  return {
    requestsFor: (pixelId: string) => requests.filter((request) => request.pixelId === pixelId),
    answerNext: (status: number, body: unknown) => queued.push({ status, body }),
    close: () => server.close(),
  };
}
