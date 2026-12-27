import { reportQuerySchema, type Activity, type Report } from "@joinsignal/contract";
import type { FastifyInstance } from "fastify";
import { readableProject } from "../projects/access.ts";
import { listActivity } from "../reports/activity.ts";
import { buildReport } from "../reports/report.ts";

const ACTIVITY_LIMIT = 50;

export async function reportRoutes(app: FastifyInstance) {
  app.get("/api/projects/:projectId/report", async (request): Promise<Report> => {
    const project = await readableProject(request);
    return buildReport(project.id, reportQuerySchema.parse(request.query).days);
  });

  app.get("/api/projects/:projectId/activity", async (request): Promise<Activity[]> => {
    const project = await readableProject(request);
    return listActivity(project.id, ACTIVITY_LIMIT);
  });
}
