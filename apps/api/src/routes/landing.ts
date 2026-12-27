import type { LandingPage } from "@joinsignal/contract";
import type { FastifyInstance } from "fastify";
import * as z from "zod";
import { db } from "../db.ts";
import { AppError } from "../errors.ts";
import { SCRIPT_URL } from "./snippet.ts";

const params = z.object({ slug: z.string().max(40) });

export async function landingRoutes(app: FastifyInstance) {
  app.get("/api/landing/:slug", async (request): Promise<LandingPage> => {
    const { slug } = params.parse(request.params);
    const project = await db.project.findUnique({ where: { slug } });
    if (!project) throw new AppError(404, "This page doesn't exist");
    return {
      projectId: project.id,
      isDemo: project.isDemo,
      scriptUrl: SCRIPT_URL,
      retentionDays: project.retentionDays,
      headline: project.landingHeadline ?? `Join ${project.channelTitle ?? project.name}`,
      text: project.landingText,
      channelTitle: project.channelTitle,
      channelLink: project.fallbackInviteLink,
    };
  });
}
