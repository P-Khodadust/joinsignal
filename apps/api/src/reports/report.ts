import type { CampaignRow, Funnel, Report, ReportDays, Retention } from "@joinsignal/contract";
import { db } from "../db.ts";
import { Prisma } from "../generated/prisma/client.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days are UTC days, and today counts as one of them. */
export async function buildReport(projectId: string, days: ReportDays): Promise<Report> {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const from = new Date(today - (days - 1) * DAY_MS);
  const previousFrom = new Date(from.getTime() - days * DAY_MS);
  // The previous period stops at the same time of day, or a morning would always look bad.
  const previousTo = new Date(now.getTime() - days * DAY_MS);

  const [[current], [previous], unattributedJoins, daily, campaigns] = await Promise.all([
    db.$queryRaw<[Funnel & Retention]>`SELECT ${counts(now)} ${visitsBetween(projectId, from, now)}`,
    db.$queryRaw<
      [Funnel & Retention]
    >`SELECT ${counts(now)} ${visitsBetween(projectId, previousFrom, previousTo)}`,
    db.join.count({ where: { projectId, visitId: null, joinedAt: { gte: from, lte: now } } }),
    db.$queryRaw<Report["daily"]>`
      SELECT to_char(day, 'YYYY-MM-DD') AS date,
             count(v.id)::int AS visits,
             count(j."joinedAt")::int AS joins
      FROM generate_series(${from}::timestamp, ${now}::timestamp, '1 day') AS day
      LEFT JOIN visit v ON v."projectId" = ${projectId}
        AND v."createdAt" >= day AND v."createdAt" < day + interval '1 day'
        AND v."createdAt" <= ${now}
      LEFT JOIN "join" j ON j."visitId" = v.id
      GROUP BY day ORDER BY day`,
    db.$queryRaw<CampaignRow[]>`
      SELECT v."utmSource" AS source, v."utmCampaign" AS campaign, ${counts(now)}
      ${visitsBetween(projectId, from, now)}
      GROUP BY v."utmSource", v."utmCampaign"
      ORDER BY joins DESC, visits DESC
      LIMIT 100`,
  ]);
  return { current, previous, unattributedJoins, daily, campaigns };
}

/** Retention needs seven full days, so newer joins are not eligible yet. */
function counts(now: Date) {
  return Prisma.sql`
    count(*)::int AS visits,
    count(v."clickedAt")::int AS clicks,
    count(j."joinedAt")::int AS joins,
    count(*) FILTER (WHERE e.status = 'accepted')::int AS accepted,
    count(*) FILTER (WHERE j."joinedAt" <= ${now}::timestamp - interval '7 days')::int AS eligible,
    count(*) FILTER (
      WHERE j."joinedAt" <= ${now}::timestamp - interval '7 days'
        AND (j."leftAt" IS NULL OR j."leftAt" > j."joinedAt" + interval '7 days')
    )::int AS retained`;
}

function visitsBetween(projectId: string, from: Date, to: Date) {
  return Prisma.sql`
    FROM visit v
    LEFT JOIN "join" j ON j."visitId" = v.id
    LEFT JOIN "conversionEvent" e ON e."joinId" = j.id
    WHERE v."projectId" = ${projectId} AND v."createdAt" >= ${from} AND v."createdAt" <= ${to}`;
}
