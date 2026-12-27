import { DEMO_PROJECT_ID } from "@joinsignal/contract";
import { db } from "../db.ts";
import { DEMO_CAMPAIGNS } from "./campaigns.ts";

const OWNER_ID = "demo-owner";
const SITE = "https://lowfare.example";
/** Enough for a 90-day report and the 90 days it is compared with. */
const PAST_DAYS = 180;
/** Reports ignore the future, so the live log keeps moving until the next nightly refresh. */
const FUTURE_DAYS = 2;

/**
 * Rebuilds the sample project around the current time.
 * Postgres makes up the rows itself: sending 18,000 of them from here took 500 MB of memory.
 */
export async function seedDemo() {
  const now = new Date();
  const campaigns = JSON.stringify(DEMO_CAMPAIGNS);

  await db.$transaction(
    async (tx) => {
      await tx.user.upsert({
        where: { id: OWNER_ID },
        create: { id: OWNER_ID, name: "JoinSignal demo", email: "demo@joinsignal.example" },
        update: {},
      });
      await tx.project.deleteMany({ where: { id: DEMO_PROJECT_ID } });
      await tx.project.create({
        data: {
          id: DEMO_PROJECT_ID,
          ownerId: OWNER_ID,
          isDemo: true,
          name: "Low Fare Alerts",
          slug: "low-fare-alerts",
          landingHeadline: "Flight deals before they sell out",
          landingText:
            "We watch fares from 40 European airports and post the unusually cheap ones. Free, about three alerts a day.",
          allowedOrigins: [SITE],
          botUsername: "lowfare_joins_bot",
          botIsReady: true,
          channelTitle: "Low Fare Alerts",
          pixelId: "000000000000000",
        },
      });

      // The same numbers after every refresh.
      await tx.$executeRaw`SELECT setseed(0.42)`;

      // Fewer visits on weekends, and slow growth over the months.
      await tx.$executeRaw`
        WITH daily AS (
          SELECT c.*, day,
                 round(c."dailyVisits" * (1 + day / 400.0) * (0.8 + random() * 0.4)
                   * CASE WHEN extract(isodow FROM ${now}::timestamp + day * interval '1 day') > 5
                          THEN 0.72 ELSE 1 END)::int AS visits
          FROM jsonb_to_recordset(${campaigns}::jsonb)
                 AS c(source text, campaign text, "dailyVisits" int, "clickRate" float),
               generate_series(${-PAST_DAYS}::int, ${FUTURE_DAYS - 1}::int) AS day
        ), visits AS (
          SELECT source, campaign, "clickRate",
                 ${now}::timestamp + (day + random()) * interval '1 day' AS at
          FROM daily, generate_series(1, daily.visits)
        )
        INSERT INTO visit (id, "projectId", "createdAt", "landingUrl",
                           "utmSource", "utmMedium", "utmCampaign", "clickedAt")
        SELECT 'demo-' || row_number() OVER (), ${DEMO_PROJECT_ID}, at, ${`${SITE}/alerts`},
               source, 'paid_social', campaign,
               CASE WHEN random() < "clickRate" THEN at + random() * interval '90 seconds' END
        FROM visits`;

      // The chance is drawn in a subquery. In WHERE, Postgres would draw once per campaign.
      await tx.$executeRaw`
        INSERT INTO "join" (id, "projectId", "visitId", "memberHash", "joinedAt")
        SELECT gen_random_uuid(), v."projectId", v.id, v.id,
               v."clickedAt" + random() * interval '4 minutes'
        FROM (SELECT *, random() AS chance FROM visit
              WHERE "projectId" = ${DEMO_PROJECT_ID} AND "clickedAt" IS NOT NULL) AS v
        JOIN jsonb_to_recordset(${campaigns}::jsonb) AS c(campaign text, "joinRate" float)
          ON c.campaign = v."utmCampaign"
        WHERE v.chance < c."joinRate"`;

      // People who find the channel without an ad.
      await tx.$executeRaw`
        INSERT INTO "join" (id, "projectId", "memberHash", "joinedAt")
        SELECT gen_random_uuid(), ${DEMO_PROJECT_ID}, 'organic-' || n,
               ${now}::timestamp + (random() * ${PAST_DAYS + FUTURE_DAYS}::int - ${PAST_DAYS}::int)
                 * interval '1 day'
        FROM generate_series(1, 500) AS n`;

      // Most people who leave do so within days.
      await tx.$executeRaw`
        UPDATE "join" j
        SET "leftAt" = j."joinedAt" + interval '10 minutes' + power(random(), 3) * interval '20 days'
        FROM (SELECT *, random() AS chance FROM visit
              WHERE "projectId" = ${DEMO_PROJECT_ID}) AS v
        JOIN jsonb_to_recordset(${campaigns}::jsonb) AS c(campaign text, "leaveRate" float)
          ON c.campaign = v."utmCampaign"
        WHERE v.id = j."visitId" AND v.chance < c."leaveRate"`;

      await tx.$executeRaw`
        INSERT INTO "conversionEvent" (id, "projectId", "joinId", "eventName", status, attempts,
                                       "createdAt", "acceptedAt", response)
        SELECT gen_random_uuid(), "projectId", id, 'Lead',
               (CASE WHEN ok THEN 'accepted' ELSE 'failed' END)::"EventStatus",
               CASE WHEN ok THEN 1 ELSE 10 END,
               "joinedAt" + interval '1 second',
               CASE WHEN ok THEN "joinedAt" + interval '1 second' END,
               CASE WHEN ok THEN '{"events_received": 1, "messages": []}'::jsonb
                    ELSE '{"error": {"message": "Service temporarily unavailable", "type": "OAuthException", "code": 2}}'::jsonb
               END
        FROM (SELECT *, random() < 0.985 AS ok FROM "join"
              WHERE "projectId" = ${DEMO_PROJECT_ID} AND "visitId" IS NOT NULL) AS joins`;
    },
    { timeout: 60_000 },
  );
}
