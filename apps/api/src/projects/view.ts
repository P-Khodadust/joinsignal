import { JOIN_LINK_SUFFIX, type Project as ProjectView } from "@joinsignal/contract";
import { db } from "../db.ts";
import { env } from "../env.ts";
import type { Project } from "../generated/prisma/client.ts";
import { SCRIPT_URL } from "../routes/snippet.ts";

/** What the dashboard may see. Tokens never leave the API. */
export async function toProjectView(project: Project): Promise<ProjectView> {
  const firstVisit = await db.visit.findFirst({
    where: { projectId: project.id },
    select: { id: true },
  });
  return {
    id: project.id,
    name: project.name,
    isDemo: project.isDemo,
    createdAt: project.createdAt.toISOString(),
    website: {
      allowedOrigins: project.allowedOrigins,
      snippet: `<script async src="${SCRIPT_URL}" data-joinsignal="${project.id}"></script>`,
      joinLink: project.fallbackInviteLink && project.fallbackInviteLink + JOIN_LINK_SUFFIX,
      hasVisits: firstVisit !== null,
    },
    landing: {
      slug: project.slug,
      url: `${env.WEB_URL}/l/${project.slug}`,
      headline: project.landingHeadline,
      text: project.landingText,
    },
    telegram: {
      botUsername: project.botUsername,
      channelTitle: project.channelTitle,
      isReady: project.botIsReady,
      useJoinRequests: project.useJoinRequests,
    },
    meta: {
      pixelId: project.pixelId,
      hasAccessToken: project.metaTokenEncrypted !== null,
      eventName: project.eventName,
    },
    retentionDays: project.retentionDays,
  };
}
