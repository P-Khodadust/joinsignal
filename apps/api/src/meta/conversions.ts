import type { TestEventResult } from "@joinsignal/contract";
import { UnrecoverableError } from "bullmq";
import { memberHash } from "../crypto.ts";
import { db } from "../db.ts";
import { env } from "../env.ts";
import { AppError } from "../errors.ts";
import type { Prisma, Project } from "../generated/prisma/client.ts";
import { metaQueue } from "../jobs/queues.ts";
import { sendToMeta } from "./client.ts";
import { buildServerEvent } from "./payload.ts";

/** Meta refuses events that are older. */
const MAX_EVENT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** The job ID stops an event from being queued twice. */
export async function queueConversion(eventId: string) {
  await metaQueue.add("send", { eventId }, { jobId: eventId });
}

/** Postgres knows what is still unsent, so events survive the loss of the queue. */
export async function queueUnsentConversions() {
  const events = await db.conversionEvent.findMany({
    where: { status: "pending", joinId: { not: null } },
    select: { id: true },
  });
  for (const event of events) await queueConversion(event.id);
}

/** Sends one event. Throws when it should be tried again. */
export async function sendConversion(eventId: string, isLastAttempt: boolean) {
  const event = await db.conversionEvent.findUnique({
    where: { id: eventId },
    include: { project: true, join: { include: { visit: true } } },
  });
  const { project, join } = event ?? {};
  if (event?.status !== "pending" || !join?.visit || !join.joinedAt) return;

  const { pixelId, metaTokenEncrypted } = project ?? {};
  if (!pixelId || !metaTokenEncrypted) {
    const response = { error: { message: "The project was disconnected from Meta" } };
    await db.conversionEvent.update({ where: { id: eventId }, data: { status: "failed", response } });
    return;
  }

  const { visit } = join;
  const result = await sendToMeta(
    { pixelId, metaTokenEncrypted },
    buildServerEvent({
      id: event.id,
      name: event.eventName,
      occurredAt: join.joinedAt,
      pageUrl: visit.landingUrl,
      externalId: join.memberHash,
      fbc: visit.fbc,
      fbp: visit.fbp,
      ip: visit.ip,
      userAgent: visit.userAgent,
    }),
  );

  const accepted = result.outcome === "accepted";
  const givesUp = result.outcome === "rejected" || (result.outcome === "retry" && isLastAttempt);
  await db.conversionEvent.update({
    where: { id: eventId },
    data: {
      status: accepted ? "accepted" : givesUp ? "failed" : "pending",
      acceptedAt: accepted ? new Date() : null,
      attempts: { increment: 1 },
      response: result.response as Prisma.InputJsonValue,
    },
  });
  if (result.outcome === "rejected") throw new UnrecoverableError(result.reason);
  if (result.outcome === "retry") throw new Error(result.reason);
}

/** A new access token usually fixes what made earlier events fail, so they get another chance. */
export async function resendFailedConversions(projectId: string) {
  const events = await db.conversionEvent.updateManyAndReturn({
    where: {
      projectId,
      status: "failed",
      join: { joinedAt: { gt: new Date(Date.now() - MAX_EVENT_AGE_MS) } },
    },
    data: { status: "pending" },
    select: { id: true },
  });
  for (const event of events) await queueConversion(event.id);
}

/** Sends a made-up join right away, so the person who pressed the button sees Meta's answer. */
export async function sendTestEvent(
  project: Project,
  testEventCode: string,
  sender: { ip: string; userAgent: string | null },
): Promise<TestEventResult> {
  const { pixelId, metaTokenEncrypted } = project;
  if (!pixelId || !metaTokenEncrypted) {
    throw new AppError(409, "Save a pixel ID and access token first");
  }
  const event = await db.conversionEvent.create({
    data: { projectId: project.id, eventName: project.eventName },
  });
  const result = await sendToMeta(
    { pixelId, metaTokenEncrypted },
    buildServerEvent({
      id: event.id,
      name: event.eventName,
      occurredAt: event.createdAt,
      pageUrl: `${env.WEB_URL}/l/${project.slug}`,
      externalId: memberHash(project.id, 0),
      fbc: null,
      fbp: null,
      ...sender,
    }),
    testEventCode,
  );
  const accepted = result.outcome === "accepted";
  await db.conversionEvent.update({
    where: { id: event.id },
    data: {
      status: accepted ? "accepted" : "failed",
      acceptedAt: accepted ? new Date() : null,
      attempts: 1,
      response: result.response as Prisma.InputJsonValue,
    },
  });
  return { accepted, message: accepted ? "Meta accepted the test event" : result.reason };
}
