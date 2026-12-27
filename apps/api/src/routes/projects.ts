import { randomBytes } from "node:crypto";
import {
  botInputSchema,
  metaInputSchema,
  projectInputSchema,
  projectSettingsSchema,
  testEventInputSchema,
  type Project as ProjectView,
  type TestEventResult,
} from "@joinsignal/contract";
import type { FastifyInstance } from "fastify";
import { requireUserId } from "../auth.ts";
import { clientIp } from "../client-ip.ts";
import { encrypt } from "../crypto.ts";
import { db } from "../db.ts";
import { AppError } from "../errors.ts";
import { Prisma } from "../generated/prisma/client.ts";
import { resendFailedConversions, sendTestEvent } from "../meta/conversions.ts";
import { ownProject, readableProject } from "../projects/access.ts";
import { toProjectView } from "../projects/view.ts";
import {
  connectBot,
  disconnectBot,
  explainTelegramErrors,
  releaseBot,
} from "../telegram/connect-bot.ts";
import { createSharedLink } from "../telegram/invite-links.ts";

export async function projectRoutes(app: FastifyInstance) {
  app.get("/api/projects", async (request): Promise<ProjectView[]> => {
    const ownerId = await requireUserId(request);
    const projects = await db.project.findMany({
      where: { ownerId },
      orderBy: { createdAt: "asc" },
    });
    return Promise.all(projects.map(toProjectView));
  });

  app.post("/api/projects", async (request, reply): Promise<ProjectView> => {
    const ownerId = await requireUserId(request);
    const { name, website } = projectInputSchema.parse(request.body);
    const project = await db.project.create({
      data: { ownerId, name, slug: newSlug(name), allowedOrigins: [website] },
    });
    reply.code(201);
    return toProjectView(project);
  });

  app.get("/api/projects/:projectId", async (request) =>
    toProjectView(await readableProject(request)),
  );

  app.patch("/api/projects/:projectId", async (request) => {
    const project = await ownProject(request);
    const { landingHeadline, landingText, ...settings } = projectSettingsSchema.parse(request.body);
    const { useJoinRequests = project.useJoinRequests } = settings;

    // Whether a link asks for approval is fixed when Telegram creates it.
    const needsNewSharedLink =
      project.fallbackInviteLink !== null && useJoinRequests !== project.useJoinRequests;
    const fallbackInviteLink = needsNewSharedLink
      ? await explainTelegramErrors(() => createSharedLink({ ...project, useJoinRequests }))
      : undefined;

    try {
      const updated = await db.project.update({
        where: { id: project.id },
        data: {
          ...settings,
          fallbackInviteLink,
          landingHeadline: landingHeadline === "" ? null : landingHeadline,
          landingText: landingText === "" ? null : landingText,
        },
      });
      return toProjectView(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AppError(409, "Another landing page already uses this address");
      }
      throw error;
    }
  });

  app.delete("/api/projects/:projectId", async (request, reply) => {
    const project = await ownProject(request);
    await releaseBot(project);
    await db.project.delete({ where: { id: project.id } });
    return reply.code(204).send();
  });

  app.put("/api/projects/:projectId/bot", async (request) => {
    const project = await ownProject(request);
    const { token } = botInputSchema.parse(request.body);
    return toProjectView(await connectBot(project, token));
  });

  app.delete("/api/projects/:projectId/bot", async (request) =>
    toProjectView(await disconnectBot(await ownProject(request))),
  );

  app.put("/api/projects/:projectId/meta", async (request) => {
    const project = await ownProject(request);
    const { pixelId, accessToken } = metaInputSchema.parse(request.body);
    const updated = await db.project.update({
      where: { id: project.id },
      data: { pixelId, metaTokenEncrypted: encrypt(accessToken) },
    });
    await resendFailedConversions(project.id);
    return toProjectView(updated);
  });

  app.post(
    "/api/projects/:projectId/test-event",
    async (request): Promise<TestEventResult> => {
      const project = await ownProject(request);
      const { testEventCode } = testEventInputSchema.parse(request.body);
      return sendTestEvent(project, testEventCode, {
        ip: clientIp(request),
        userAgent: request.headers["user-agent"] ?? null,
      });
    },
  );
}

/** Readable, with a random ending so that two projects of the same name don't clash. */
function newSlug(name: string): string {
  const words = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
  return `${words || "channel"}-${randomBytes(3).toString("hex")}`;
}
