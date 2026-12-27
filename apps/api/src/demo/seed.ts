import { DEMO_PROJECT_ID } from "@joinsignal/contract";
import { db } from "../db.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { DEMO_CAMPAIGNS } from "./campaigns.ts";

const OWNER_ID = "demo-owner";
const SITE = "https://lowfare.example";
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Enough for a 90-day report and the 90 days it is compared with. */
const PAST_DAYS = 180;
/** Reports ignore the future, so the live log keeps moving until the next daily refresh. */
const FUTURE_DAYS = 2;

/** Rebuilds the sample project around the current time. */
export async function seedDemo() {
  const rows = generate(new Date());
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
      await tx.visit.createMany({ data: rows.visits });
      await tx.join.createMany({ data: rows.joins });
      await tx.conversionEvent.createMany({ data: rows.events });
    },
    { timeout: 60_000 },
  );
}

function generate(now: Date) {
  const random = seededRandom(20_260_501);
  const chance = (rate: number) => random() < rate;
  const minutes = (from: number, to: number) => (from + random() * (to - from)) * MINUTE_MS;

  const visits: Prisma.VisitCreateManyInput[] = [];
  const joins: Prisma.JoinCreateManyInput[] = [];
  const events: Prisma.ConversionEventCreateManyInput[] = [];

  const addJoin = (visitId: string | null, joinedAt: Date, leaveRate: number) => {
    const id = `demo-join-${joins.length}`;
    // Most people who leave do so within days.
    const leftAt = new Date(joinedAt.getTime() + random() ** 3 * 20 * DAY_MS + minutes(5, 60));
    joins.push({
      id,
      projectId: DEMO_PROJECT_ID,
      visitId,
      memberHash: id,
      joinedAt,
      leftAt: chance(leaveRate) && leftAt < now ? leftAt : null,
    });
    return id;
  };

  for (let day = -PAST_DAYS; day < FUTURE_DAYS; day++) {
    const dayStart = now.getTime() + day * DAY_MS;
    const weekday = new Date(dayStart).getUTCDay();
    const weekendDip = weekday === 0 || weekday === 6 ? 0.72 : 1;
    const growth = 1 + day / (PAST_DAYS * 2.2);

    for (const { source, campaign, dailyVisits, ...rates } of DEMO_CAMPAIGNS) {
      const count = Math.round(dailyVisits * weekendDip * growth * (0.8 + random() * 0.4));
      for (let index = 0; index < count; index++) {
        const id = `demo-visit-${visits.length}`;
        const createdAt = new Date(dayStart + random() * DAY_MS);
        const clickedAt = chance(rates.clickRate)
          ? new Date(createdAt.getTime() + minutes(0.1, 1.5))
          : null;
        visits.push({
          id,
          projectId: DEMO_PROJECT_ID,
          createdAt,
          landingUrl: `${SITE}/alerts`,
          utmSource: source,
          utmMedium: "paid_social",
          utmCampaign: campaign,
          clickedAt,
        });
        if (!clickedAt || !chance(rates.joinRate)) continue;

        const joinedAt = new Date(clickedAt.getTime() + minutes(0.1, 4));
        const joinId = addJoin(id, joinedAt, rates.leaveRate);
        events.push(demoEvent(joinId, joinedAt, chance(0.985)));
      }
    }
    for (let index = 0; index < 4; index++) {
      if (chance(0.7)) addJoin(null, new Date(dayStart + random() * DAY_MS), 0.15);
    }
  }
  return { visits, joins, events };
}

function demoEvent(
  joinId: string,
  joinedAt: Date,
  accepted: boolean,
): Prisma.ConversionEventCreateManyInput {
  const sentAt = new Date(joinedAt.getTime() + 1200);
  return {
    projectId: DEMO_PROJECT_ID,
    joinId,
    eventName: "Lead",
    status: accepted ? "accepted" : "failed",
    attempts: accepted ? 1 : 10,
    createdAt: sentAt,
    acceptedAt: accepted ? sentAt : null,
    response: accepted
      ? { events_received: 1, messages: [] }
      : { error: { message: "Service temporarily unavailable", type: "OAuthException", code: 2 } },
  };
}

/** The same numbers on every run, so screenshots and the demo match. (mulberry32) */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}
