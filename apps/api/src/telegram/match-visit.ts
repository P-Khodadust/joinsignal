import type { ChatInviteLink } from "grammy/types";
import { db } from "../db.ts";
import type { Join, Visit } from "../generated/prisma/client.ts";

type LinkVisit = Visit & { join: Join | null };

/**
 * Finds the visit a personal invite link was made for. The name covers a double click, where two
 * links exist but only the last URL was saved.
 */
export async function findLinkVisit(
  projectId: string,
  link: ChatInviteLink | undefined,
): Promise<LinkVisit | null> {
  if (!link) return null;
  return db.visit.findFirst({
    where: {
      projectId,
      OR: [{ inviteLink: link.invite_link }, ...(link.name ? [{ id: link.name }] : [])],
    },
    include: { join: true },
  });
}

/** A visit counts for one member only. A friend who got the link forwarded isn't an ad result. */
export function creditedVisitId(visit: LinkVisit | null, memberHash: string): string | null {
  if (!visit || (visit.join && visit.join.memberHash !== memberHash)) return null;
  return visit.id;
}
