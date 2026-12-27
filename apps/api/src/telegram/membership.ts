import type { ChatMember, ChatMemberUpdated } from "grammy/types";
import type { Join } from "../generated/prisma/client.ts";

function isInside(member: ChatMember): boolean {
  if (member.status === "restricted") return member.is_member;
  return member.status !== "left" && member.status !== "kicked";
}

/** Promotions and restrictions also arrive as member updates. They change nothing here. */
export function membershipChange(update: ChatMemberUpdated): "joined" | "left" | null {
  const before = isInside(update.old_chat_member);
  const after = isInside(update.new_chat_member);
  if (before === after) return null;
  return after ? "joined" : "left";
}

export function canInvite(member: ChatMember): boolean {
  return member.status === "administrator" && member.can_invite_users;
}

type KnownJoin = Pick<Join, "visitId" | "joinedAt" | "leftAt">;

/**
 * Works out what a join means for someone we may have seen before.
 * Each member converts once: rejoining only clears the leave, unless this is the first time they
 * come through a personal link.
 */
export function decideJoin(known: KnownJoin | null, linkVisitId: string | null, at: Date) {
  // Telegram can deliver an update twice. An old one must not undo a later leave.
  if (known?.leftAt && at < known.leftAt) return null;

  const visitId = known?.visitId ?? linkVisitId;
  const isFirstAttributedJoin = visitId !== null && (!known?.joinedAt || !known.visitId);
  return {
    visitId,
    joinedAt: isFirstAttributedJoin ? at : (known?.joinedAt ?? at),
    leftAt: null,
    isConversion: isFirstAttributedJoin,
  };
}
