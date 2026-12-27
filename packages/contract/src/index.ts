import * as z from "zod";

/** The public sample project. Everyone can read it, nobody can change it. */
export const DEMO_PROJECT_ID = "00000000-0000-7000-8000-00000000de30";

/** Join buttons link to the channel with this ending, which tells the snippet to take over. */
export const JOIN_LINK_SUFFIX = "#joinsignal";

/** Meta standard events a confirmed join can be reported as. */
export const eventNameSchema = z.enum(["Lead", "CompleteRegistration", "Subscribe"]);
export type EventName = z.infer<typeof eventNameSchema>;

export type ApiError = { error: string };

// Website snippet and landing page

/** What the website snippet sends when someone lands on a page. */
export const visitInputSchema = z.object({
  // Site owners see these messages in the browser console.
  project: z.uuid("Set data-joinsignal to your project's ID"),
  url: z.url({ protocol: /^https?$/, error: "The page needs an http or https address" }).max(4096),
  fbc: z.string().max(1024).optional(),
  fbp: z.string().max(256).optional(),
});
export type VisitInput = z.infer<typeof visitInputSchema>;

/** Where the join button leads for this visit. */
export type VisitCreated = { joinUrl: string };

export type LandingPage = {
  projectId: string;
  isDemo: boolean;
  scriptUrl: string;
  /** Days until what could identify the visitor is erased. */
  retentionDays: number;
  headline: string;
  text: string | null;
  channelTitle: string | null;
  /** Used when the snippet can't run. */
  channelLink: string | null;
};

// Projects

/** Accepts "example.com" as well as a full address, and keeps only the origin. */
const websiteSchema = z
  .string()
  .trim()
  .min(1, "Enter your website's address")
  .transform((value) => (/^https?:\/\//i.test(value) ? value : `https://${value}`))
  .pipe(z.url({ protocol: /^https?$/, error: "That doesn't look like a website address" }))
  .transform((value) => new URL(value).origin);

const nameSchema = z.string().trim().min(1, "Give the project a name").max(60);

export const projectInputSchema = z.object({ name: nameSchema, website: websiteSchema });
export type ProjectInput = z.input<typeof projectInputSchema>;

export const projectSettingsSchema = z
  .object({
    name: nameSchema,
    allowedOrigins: z.array(websiteSchema).min(1, "Add at least one website").max(20),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/, {
        error: "Use 3 to 40 lowercase letters, numbers and dashes",
      }),
    landingHeadline: z.string().trim().max(120),
    landingText: z.string().trim().max(600),
    useJoinRequests: z.boolean(),
    eventName: eventNameSchema,
    // Less than 8 days could erase data that a delayed Meta event still needs.
    retentionDays: z.number().int().min(8).max(730),
  })
  .partial();
export type ProjectSettings = z.input<typeof projectSettingsSchema>;

export const botInputSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^\d+:[\w-]{30,}$/, "Paste the whole token from BotFather, like 123456:ABC-DEF..."),
});
export type BotInput = z.input<typeof botInputSchema>;

export const metaInputSchema = z.object({
  pixelId: z.string().trim().regex(/^\d{5,20}$/, "A pixel ID contains only digits"),
  accessToken: z.string().trim().min(20, "Paste the whole access token").max(1000),
});
export type MetaInput = z.input<typeof metaInputSchema>;

export const testEventInputSchema = z.object({
  testEventCode: z
    .string()
    .trim()
    .regex(/^TEST\w+$/, "Copy the code from Events Manager. It starts with TEST"),
});
export type TestEventInput = z.input<typeof testEventInputSchema>;

export type TestEventResult = { accepted: boolean; message: string };

export type Project = {
  id: string;
  name: string;
  isDemo: boolean;
  createdAt: string;
  website: {
    allowedOrigins: string[];
    snippet: string;
    /** The address to use for join buttons. Missing until a channel is connected. */
    joinLink: string | null;
    hasVisits: boolean;
  };
  landing: { slug: string; url: string; headline: string | null; text: string | null };
  telegram: {
    botUsername: string | null;
    channelTitle: string | null;
    /** False when the bot isn't an admin with the right to invite people. */
    isReady: boolean;
    useJoinRequests: boolean;
  };
  meta: { pixelId: string | null; hasAccessToken: boolean; eventName: EventName };
  retentionDays: number;
};

// Reports

export const REPORT_DAYS = [7, 30, 90] as const;
export const reportQuerySchema = z.object({
  days: z.coerce.number().pipe(z.literal(REPORT_DAYS)).default(30),
});
export type ReportDays = (typeof REPORT_DAYS)[number];

/** Each step counts visits that started in the period and got at least this far. */
export type Funnel = { visits: number; clicks: number; joins: number; accepted: number };

export type Retention = {
  /** People who joined at least 7 days ago. Later joins can't be judged yet. */
  eligible: number;
  retained: number;
};

export type CampaignRow = Funnel &
  Retention & { source: string | null; campaign: string | null };

export type Report = {
  current: Funnel & Retention;
  previous: Funnel & Retention;
  /** Joins that came through the channel's other links. */
  unattributedJoins: number;
  daily: { date: string; visits: number; joins: number }[];
  campaigns: CampaignRow[];
};

export const ACTIVITY_TYPES = [
  "visit",
  "click",
  "request",
  "join",
  "leave",
  "event_pending",
  "event_accepted",
  "event_failed",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export type Activity = {
  id: string;
  type: ActivityType;
  at: string;
  source: string | null;
  campaign: string | null;
  /** For Meta events. */
  eventName: EventName | null;
  isTest: boolean;
  attempts: number | null;
  response: unknown;
};
