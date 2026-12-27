import { GrammyError } from "grammy";
import type { ChatJoinRequest, ChatMemberUpdated, Update } from "grammy/types";
import { memberHash } from "../crypto.ts";
import { db } from "../db.ts";
import type { Project } from "../generated/prisma/client.ts";
import { queueConversion } from "../meta/conversions.ts";
import { projectBot } from "./client.ts";
import { createSharedLink } from "./invite-links.ts";
import { creditedVisitId, findLinkVisit } from "./match-visit.ts";
import { canInvite, decideJoin, membershipChange } from "./membership.ts";

/** Telegram leaves out chat_member unless a bot asks for it. */
export const ALLOWED_UPDATES = ["chat_member", "chat_join_request", "my_chat_member"] as const;

/** Safe to run twice for the same update, because failed jobs are retried. */
export async function handleUpdate(projectId: string, update: Update): Promise<void> {
  const project = await db.project.findUnique({ where: { id: projectId } });
  if (!project) return;

  if (update.my_chat_member) return handleBotStatus(project, update.my_chat_member);

  const event = update.chat_member ?? update.chat_join_request;
  if (!event || BigInt(event.chat.id) !== project.channelId) return;
  if (update.chat_join_request) return handleJoinRequest(project, update.chat_join_request);
  if (update.chat_member) return handleMember(project, update.chat_member);
}

/** Adding the bot to a channel connects that channel. Losing its rights shows as a warning. */
async function handleBotStatus(project: Project, update: ChatMemberUpdated) {
  const { chat } = update;
  if (chat.type !== "channel" && chat.type !== "supergroup") return;
  const channelId = BigInt(chat.id);
  if (project.channelId && project.channelId !== channelId) return;

  const botIsReady = canInvite(update.new_chat_member);
  if (!project.channelId && !botIsReady) return;

  await db.project.update({
    where: { id: project.id },
    data: {
      botIsReady,
      channelId,
      channelTitle: chat.title,
      ...(botIsReady && !project.fallbackInviteLink
        ? { fallbackInviteLink: await createSharedLink({ ...project, channelId }) }
        : {}),
    },
  });
}

async function handleJoinRequest(project: Project, request: ChatJoinRequest) {
  const hash = memberHash(project.id, request.from.id);
  const visit = await findLinkVisit(project.id, request.invite_link);
  const isSharedLink = request.invite_link?.invite_link === project.fallbackInviteLink;
  // Requests through the channel's other links are for its admins to decide.
  if (!visit && !isSharedLink) return;

  const requestedAt = new Date(request.date * 1000);
  const known = await db.join.findUnique({
    where: { projectId_memberHash: { projectId: project.id, memberHash: hash } },
  });
  const visitId = known?.visitId ?? creditedVisitId(visit, hash);
  await db.join.upsert({
    where: { projectId_memberHash: { projectId: project.id, memberHash: hash } },
    create: { projectId: project.id, memberHash: hash, visitId, requestedAt },
    // Someone who already joined once keeps their visit, so the join itself decides below.
    update: known?.joinedAt ? { requestedAt } : { requestedAt, visitId },
  });

  try {
    await projectBot(project)?.approveChatJoinRequest(request.chat.id, request.from.id);
  } catch (error) {
    if (!isAlreadyDecided(error)) throw error;
  }
}

/** An admin was faster, or the person withdrew the request. */
function isAlreadyDecided(error: unknown): boolean {
  return (
    error instanceof GrammyError &&
    /USER_ALREADY_PARTICIPANT|HIDE_REQUESTER_MISSING/.test(error.description)
  );
}

async function handleMember(project: Project, update: ChatMemberUpdated) {
  const change = membershipChange(update);
  if (!change || update.new_chat_member.user.is_bot) return;

  const at = new Date(update.date * 1000);
  const hash = memberHash(project.id, update.new_chat_member.user.id);
  const key = { projectId_memberHash: { projectId: project.id, memberHash: hash } };

  if (change === "left") {
    // No match means they joined before JoinSignal was connected.
    await db.join.updateMany({
      where: { projectId: project.id, memberHash: hash, joinedAt: { lte: at } },
      data: { leftAt: at },
    });
    return;
  }

  const [known, visit] = await Promise.all([
    db.join.findUnique({ where: key }),
    findLinkVisit(project.id, update.invite_link),
  ]);
  const decision = decideJoin(known, creditedVisitId(visit, hash), at);
  if (!decision) return;
  const { visitId, joinedAt, leftAt, isConversion } = decision;
  const reportToMeta = isConversion && project.pixelId && project.metaTokenEncrypted;
  // One write, so a crash can't leave a join behind without its event.
  const join = await db.join.upsert({
    where: key,
    create: {
      projectId: project.id,
      memberHash: hash,
      visitId,
      joinedAt,
      event: reportToMeta ? { create: newEvent(project) } : undefined,
    },
    update: {
      visitId,
      joinedAt,
      leftAt,
      event: reportToMeta ? { create: newEvent(project) } : undefined,
    },
    include: { event: true },
  });
  if (reportToMeta && join.event) await queueConversion(join.event.id);
}

function newEvent(project: Project) {
  return { projectId: project.id, eventName: project.eventName };
}
