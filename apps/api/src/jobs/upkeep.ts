import { db } from "../db.ts";
import { env } from "../env.ts";
import { seedDemo } from "../demo/seed.ts";
import { queueUnsentConversions } from "../meta/conversions.ts";

/** Erases what can identify a visitor once a project's retention period is over. */
export async function eraseOldVisitorData(): Promise<number> {
  return db.$executeRaw`
    UPDATE visit v
    SET ip = NULL, "userAgent" = NULL, fbc = NULL, fbp = NULL,
        -- The query string holds the click ID.
        "landingUrl" = split_part(v."landingUrl", '?', 1)
    FROM project p
    WHERE p.id = v."projectId"
      AND v."createdAt" < ${new Date()}::timestamp - make_interval(days => p."retentionDays")
      AND (v.ip IS NOT NULL OR v."userAgent" IS NOT NULL)`;
}

export async function runUpkeep() {
  await queueUnsentConversions();
  await eraseOldVisitorData();
  if (env.SEED_DEMO) await seedDemo();
}
