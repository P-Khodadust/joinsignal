import * as z from "zod";

/** Meta standard events a confirmed join can be reported as. */
export const eventNameSchema = z.enum(["Lead", "CompleteRegistration", "Subscribe"]);
export type EventName = z.infer<typeof eventNameSchema>;
