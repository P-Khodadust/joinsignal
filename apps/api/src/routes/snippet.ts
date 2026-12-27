import { readFileSync } from "node:fs";
import type { FastifyInstance } from "fastify";

const script = readFileSync(new URL("../snippet/snippet.js", import.meta.url), "utf8");

export async function snippetRoutes(app: FastifyInstance) {
  app.get("/s.js", async (_request, reply) =>
    reply
      .type("text/javascript; charset=utf-8")
      .header("cache-control", "public, max-age=3600")
      .send(script),
  );
}
