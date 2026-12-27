import type { FastifyRequest } from "fastify";
import * as z from "zod";
import { requireUserId } from "../auth.ts";
import { db } from "../db.ts";
import { AppError } from "../errors.ts";
import type { Project } from "../generated/prisma/client.ts";

const params = z.object({ projectId: z.uuid() });
const notFound = () => new AppError(404, "This project doesn't exist, or it isn't yours");

/** The caller's own project, or the public demo. */
export async function readableProject(request: FastifyRequest): Promise<Project> {
  const { projectId } = params.parse(request.params);
  const project = await db.project.findUnique({ where: { id: projectId } });
  if (project?.isDemo) return project;
  const userId = await requireUserId(request);
  if (!project || project.ownerId !== userId) throw notFound();
  return project;
}

export async function ownProject(request: FastifyRequest): Promise<Project> {
  const { projectId } = params.parse(request.params);
  const ownerId = await requireUserId(request);
  const project = await db.project.findUnique({ where: { id: projectId, ownerId } });
  if (!project) throw notFound();
  return project;
}
