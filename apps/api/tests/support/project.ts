import { randomInt, randomUUID } from "node:crypto";
import { encrypt } from "../../src/crypto.ts";
import { db } from "../../src/db.ts";
import type { Prisma } from "../../src/generated/prisma/client.ts";

export const SITE = "https://shop.example.com";
export const FALLBACK_LINK = "https://t.me/+shared";

/** A project with a connected bot, owned by a new user. */
export async function createProject(overrides: Partial<Prisma.ProjectUncheckedCreateInput> = {}) {
  const id = randomUUID();
  const botId = randomInt(1, 2 ** 40);
  await db.user.create({ data: { id, name: "Test owner", email: `${id}@example.com` } });
  return db.project.create({
    data: {
      ownerId: id,
      name: "Test project",
      slug: id,
      allowedOrigins: [SITE],
      botId,
      botTokenEncrypted: encrypt(`${botId}:test-token`),
      botIsReady: true,
      channelId: -1_000_000_000_000 - randomInt(1, 2 ** 40),
      fallbackInviteLink: FALLBACK_LINK,
      ...overrides,
    },
  });
}
