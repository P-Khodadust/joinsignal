import type { FastifyBaseLogger } from "fastify";
import { db } from "../db.ts";
import type { Project, Visit } from "../generated/prisma/client.ts";
import { projectBot } from "./client.ts";

/** A visitor is waiting for the redirect, so give up on Telegram early. */
const CLICK_TIMEOUT_SECONDS = 3;

/**
 * Records the click and returns the link that leads into the channel: a personal one, or the
 * project's shared link when Telegram is slow, rate-limited or refuses.
 */
export async function linkForClick(
  visit: Visit & { project: Project },
  log: FastifyBaseLogger,
): Promise<string | null> {
  if (visit.inviteLink) return visit.inviteLink;

  const { project } = visit;
  const inviteLink = await createPersonalLink(visit, log);
  await db.visit.update({
    where: { id: visit.id },
    // A double click runs this twice. A failed second try must not erase the first link.
    data: { clickedAt: visit.clickedAt ?? new Date(), inviteLink: inviteLink ?? undefined },
  });
  return inviteLink ?? project.fallbackInviteLink;
}

async function createPersonalLink(
  visit: Visit & { project: Project },
  log: FastifyBaseLogger,
): Promise<string | null> {
  const { project } = visit;
  try {
    const bot = projectBot(project, CLICK_TIMEOUT_SECONDS);
    if (!bot || !project.channelId) return null;
    const link = await bot.createChatInviteLink(Number(project.channelId), {
      name: visit.id,
      // Telegram allows only one of the two on a link.
      ...(project.useJoinRequests ? { creates_join_request: true } : { member_limit: 1 }),
    });
    return link.invite_link;
  } catch (error) {
    log.warn({ err: error, projectId: project.id }, "Could not create a personal invite link");
    return null;
  }
}

/** The link visitors get when a personal one isn't available. Anyone can use it, any time. */
export async function createSharedLink(
  project: Pick<Project, "botTokenEncrypted" | "channelId" | "useJoinRequests">,
): Promise<string> {
  const bot = projectBot(project);
  if (!bot || !project.channelId) throw new Error("The project has no bot or channel yet");
  const link = await bot.createChatInviteLink(Number(project.channelId), {
    name: "JoinSignal shared link",
    creates_join_request: project.useJoinRequests,
  });
  return link.invite_link;
}
