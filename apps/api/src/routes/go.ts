import type { FastifyInstance } from "fastify";
import * as z from "zod";
import { db } from "../db.ts";
import { validFbp } from "../meta/click-id.ts";
import { linkForClick } from "../telegram/invite-links.ts";

const params = z.object({ visitId: z.string().max(32) });
const query = z.object({ fbp: z.string().max(256).optional() });

/**
 * The join button. Leads to the visitor's personal invite link. People open it in the browser, so
 * problems are plain text.
 */
export async function goRoutes(app: FastifyInstance) {
  // Link previews send HEAD requests, which must not count as clicks.
  app.get("/go/:visitId", { exposeHeadRoute: false }, async (request, reply) => {
    const { visitId } = params.parse(request.params);
    const visit = await db.visit.findUnique({
      where: { id: visitId },
      include: { project: true },
    });
    if (!visit) return reply.code(404).send("This join link doesn't exist.");

    // The pixel often sets its cookie only after the snippet has already reported the visit.
    const fbp = validFbp(query.parse(request.query).fbp);
    if (fbp && !visit.fbp) await db.visit.update({ where: { id: visit.id }, data: { fbp } });

    const link = await linkForClick(visit, request.log);
    if (!link) {
      return reply.code(503).send("This channel isn't connected yet. Please try again later.");
    }
    return reply.header("cache-control", "no-store").redirect(link);
  });
}
