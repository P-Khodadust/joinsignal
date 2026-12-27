import cors from "@fastify/cors";
import { visitInputSchema, type VisitCreated } from "@joinsignal/contract";
import type { FastifyInstance } from "fastify";
import { clientIp } from "../client-ip.ts";
import { db } from "../db.ts";
import { env } from "../env.ts";
import { buildFbc, validFbp } from "../meta/click-id.ts";

const UTM_MAX_LENGTH = 200;

/** Called by the snippet, from any website a project allows. */
export async function visitRoutes(app: FastifyInstance) {
  // The project's own list of websites is checked below, once we know the project.
  await app.register(cors, { origin: true, methods: ["POST"], maxAge: 86_400 });

  app.post("/v1/visits", async (request, reply): Promise<VisitCreated | undefined> => {
    const input = visitInputSchema.parse(request.body);
    const project = await db.project.findUnique({ where: { id: input.project } });
    // Nobody may add to the sample data.
    if (!project || project.isDemo) return reply.code(404).send({ error: "Unknown project" });

    const { origin } = request.headers;
    if (!origin || !isAllowedSite(origin, project.allowedOrigins)) {
      return reply.code(403).send({
        error: `Add ${origin ?? "this website"} to the project's allowed websites in JoinSignal`,
      });
    }

    const visit = await db.visit.create({
      data: {
        projectId: project.id,
        landingUrl: input.url,
        ...utmParams(input.url),
        fbc: buildFbc(input.url, input.fbc, new Date()),
        fbp: validFbp(input.fbp),
        ip: clientIp(request),
        userAgent: request.headers["user-agent"],
      },
    });
    return reply.code(201).send({ joinUrl: `${env.API_URL}/go/${visit.id}` });
  });
}

/** Treats www.example.com and example.com as one website. */
export function isAllowedSite(origin: string, allowedOrigins: string[]): boolean {
  const withoutWww = (url: string) => url.replace("://www.", "://");
  return [env.WEB_URL, ...allowedOrigins].some((site) => withoutWww(site) === withoutWww(origin));
}

export function utmParams(pageUrl: string) {
  const params = new URL(pageUrl).searchParams;
  // Postgres text can't hold NUL characters.
  const read = (name: string) =>
    params.get(name)?.replaceAll("\0", "").trim().slice(0, UTM_MAX_LENGTH) || undefined;
  return {
    utmSource: read("utm_source"),
    utmMedium: read("utm_medium"),
    utmCampaign: read("utm_campaign"),
    utmContent: read("utm_content"),
    utmTerm: read("utm_term"),
  };
}
