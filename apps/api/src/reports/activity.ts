import type { Activity } from "@joinsignal/contract";
import { db } from "../db.ts";

type Row = Omit<Activity, "at"> & { at: Date };

/** The newest things that happened, read from the same rows the reports use. */
export async function listActivity(projectId: string, limit: number): Promise<Activity[]> {
  const rows = await db.$queryRaw<Row[]>`
    WITH project_visit AS (
      SELECT * FROM visit WHERE "projectId" = ${projectId}
    ), project_join AS (
      SELECT j.*, v."utmSource", v."utmCampaign"
      FROM "join" j LEFT JOIN visit v ON v.id = j."visitId"
      WHERE j."projectId" = ${projectId}
    ), happened AS (
      SELECT id, 'visit' AS type, "createdAt" AS at, "utmSource" AS source,
             "utmCampaign" AS campaign, NULL AS "eventName", false AS "isTest",
             NULL::int AS attempts, NULL::jsonb AS response
      FROM project_visit
      UNION ALL
      SELECT id, 'click', "clickedAt", "utmSource", "utmCampaign", NULL, false, NULL, NULL
      FROM project_visit
      UNION ALL
      SELECT id, 'request', "requestedAt", "utmSource", "utmCampaign", NULL, false, NULL, NULL
      FROM project_join
      UNION ALL
      SELECT id, 'join', "joinedAt", "utmSource", "utmCampaign", NULL, false, NULL, NULL
      FROM project_join
      UNION ALL
      SELECT id, 'leave', "leftAt", "utmSource", "utmCampaign", NULL, false, NULL, NULL
      FROM project_join
      UNION ALL
      SELECT e.id, 'event_' || e.status, coalesce(e."acceptedAt", e."createdAt"),
             j."utmSource", j."utmCampaign", e."eventName"::text, e."joinId" IS NULL,
             e.attempts, e.response
      FROM "conversionEvent" e LEFT JOIN project_join j ON j.id = e."joinId"
      WHERE e."projectId" = ${projectId}
    )
    SELECT * FROM happened
    WHERE at <= ${new Date()}
    ORDER BY at DESC, type
    LIMIT ${limit}`;
  return rows.map((row) => ({ ...row, at: row.at.toISOString() }));
}
