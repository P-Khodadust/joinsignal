import { DEMO_PROJECT_ID, type Activity, type Report } from "@joinsignal/contract";
import { afterAll, expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";
import { db } from "../../src/db.ts";
import { seedDemo } from "../../src/demo/seed.ts";
import { eraseOldVisitorData } from "../../src/jobs/upkeep.ts";
import { listActivity } from "../../src/reports/activity.ts";
import { buildReport } from "../../src/reports/report.ts";
import { createProject } from "../support/project.ts";

const app = await buildApp();
afterAll(() => app.close());

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

type Step = { at: Date; campaign?: string; clicked?: true; joined?: true; leftAt?: Date; accepted?: boolean };

async function addVisit(projectId: string, step: Step) {
  const visit = await db.visit.create({
    data: {
      projectId,
      createdAt: step.at,
      landingUrl: "https://shop.example.com/offer?fbclid=AbC",
      utmSource: step.campaign && "facebook",
      utmCampaign: step.campaign,
      clickedAt: step.clicked && step.at,
      ip: "203.0.113.7",
      userAgent: "Test Browser",
      fbc: "fb.1.1.AbC",
    },
  });
  if (!step.joined) return visit;
  await db.join.create({
    data: {
      projectId,
      visitId: visit.id,
      memberHash: visit.id,
      joinedAt: step.at,
      leftAt: step.leftAt,
      event:
        step.accepted === undefined
          ? undefined
          : {
              create: {
                projectId,
                eventName: "Lead",
                status: step.accepted ? "accepted" : "failed",
                acceptedAt: step.accepted ? step.at : null,
              },
            },
    },
  });
  return visit;
}

test("the report counts each step, each campaign and 7-day retention", async () => {
  const project = await createProject();
  const add = (step: Step) => addVisit(project.id, step);
  await add({ at: daysAgo(10), campaign: "spring" });
  await add({ at: daysAgo(10), campaign: "spring", clicked: true });
  await add({ at: daysAgo(10), campaign: "spring", clicked: true, joined: true, accepted: true });
  // Left after 2 days: not retained. Left after 8 days: retained.
  await add({ at: daysAgo(10), campaign: "spring", clicked: true, joined: true, accepted: true, leftAt: daysAgo(8) });
  await add({ at: daysAgo(10), campaign: "spring", clicked: true, joined: true, accepted: false, leftAt: daysAgo(2) });
  // Joined yesterday: too early to judge.
  await add({ at: daysAgo(1), clicked: true, joined: true, accepted: true });
  await add({ at: daysAgo(35), campaign: "winter", clicked: true });
  await db.join.create({
    data: { projectId: project.id, memberHash: "organic", joinedAt: daysAgo(3) },
  });

  const report = await buildReport(project.id, 30);
  expect(report.current).toEqual({ visits: 6, clicks: 5, joins: 4, accepted: 3, eligible: 3, retained: 2 });
  expect(report.previous).toMatchObject({ visits: 1, clicks: 1, joins: 0 });
  expect(report.unattributedJoins).toBe(1);
  expect(report.campaigns).toEqual([
    { source: "facebook", campaign: "spring", visits: 5, clicks: 4, joins: 3, accepted: 2, eligible: 3, retained: 2 },
    { source: null, campaign: null, visits: 1, clicks: 1, joins: 1, accepted: 1, eligible: 0, retained: 0 },
  ]);
  expect(report.daily).toHaveLength(30);
  expect(report.daily.at(-1)?.date).toBe(new Date().toISOString().slice(0, 10));
  expect(report.daily.reduce((sum, day) => sum + day.visits, 0)).toBe(6);
  expect(report.daily.reduce((sum, day) => sum + day.joins, 0)).toBe(4);
});

test("an empty project gets zeros, not an error", async () => {
  const project = await createProject();
  const report = await buildReport(project.id, 7);
  expect(report.current).toEqual({ visits: 0, clicks: 0, joins: 0, accepted: 0, eligible: 0, retained: 0 });
  expect(report.campaigns).toEqual([]);
  expect(report.daily).toHaveLength(7);
  expect(await listActivity(project.id, 10)).toEqual([]);
});

test("the activity log lists every step, newest first", async () => {
  const project = await createProject();
  await addVisit(project.id, { at: daysAgo(3), campaign: "spring", clicked: true, joined: true, accepted: true, leftAt: daysAgo(1) });
  const activity = await listActivity(project.id, 10);
  expect(activity.map((entry) => entry.type)).toEqual(["leave", "click", "event_accepted", "join", "visit"]);
  expect(activity.every((entry) => entry.campaign === "spring")).toBe(true);
  expect(await listActivity(project.id, 2)).toHaveLength(2);
});

test("visitor data is erased after the retention period, and the counts stay", async () => {
  const project = await createProject({ retentionDays: 30 });
  const old = await addVisit(project.id, { at: daysAgo(31), campaign: "spring", clicked: true });
  const recent = await addVisit(project.id, { at: daysAgo(29), campaign: "spring" });
  await eraseOldVisitorData();
  expect(await db.visit.findUnique({ where: { id: old.id } })).toMatchObject({
    ip: null,
    userAgent: null,
    fbc: null,
    landingUrl: "https://shop.example.com/offer",
    utmCampaign: "spring",
  });
  expect(await db.visit.findUnique({ where: { id: recent.id } })).toMatchObject({
    ip: "203.0.113.7",
  });
});

test("everyone can read the demo, nobody can change it", { timeout: 30_000 }, async () => {
  await seedDemo();
  const url = `/api/projects/${DEMO_PROJECT_ID}`;
  const [project, report, activity] = await Promise.all(
    [url, `${url}/report?days=30`, `${url}/activity`].map(async (path) => (await app.inject(path)).json()),
  );
  expect(project).toMatchObject({ isDemo: true, name: "Low Fare Alerts" });
  const { current, campaigns } = report as Report;
  expect(current.visits).toBeGreaterThan(current.clicks);
  expect(current.clicks).toBeGreaterThan(current.joins);
  expect(current.joins).toBeGreaterThan(current.accepted);
  expect(campaigns).toHaveLength(5);
  for (const campaign of campaigns) {
    expect(campaign.joins).toBeGreaterThan(0);
    expect(campaign.joins).toBeLessThan(campaign.clicks);
    expect(campaign.retained).toBeGreaterThan(0);
    expect(campaign.retained).toBeLessThan(campaign.eligible);
  }
  expect((activity as Activity[]).every((entry) => new Date(entry.at) <= new Date())).toBe(true);
  expect((await app.inject({ method: "PATCH", url, payload: { name: "x" } })).statusCode).toBe(401);
  const visit = await app.inject({
    method: "POST",
    url: "/v1/visits",
    headers: { origin: "https://lowfare.example" },
    payload: { project: DEMO_PROJECT_ID, url: "https://lowfare.example/" },
  });
  expect(visit.statusCode).toBe(404);
});
