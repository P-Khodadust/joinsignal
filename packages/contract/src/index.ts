import * as z from "zod";

/** Meta standard events a confirmed join can be reported as. */
export const eventNameSchema = z.enum(["Lead", "CompleteRegistration", "Subscribe"]);
export type EventName = z.infer<typeof eventNameSchema>;

/** What the website snippet sends when someone lands on a page. */
export const visitInputSchema = z.object({
  project: z.uuid(),
  url: z.url({ protocol: /^https?$/ }).max(4096),
  fbc: z.string().max(1024).optional(),
  fbp: z.string().max(256).optional(),
});
export type VisitInput = z.infer<typeof visitInputSchema>;

/** Where the join button leads for this visit. */
export type VisitCreated = { joinUrl: string };
