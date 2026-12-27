import type { EventName } from "@joinsignal/contract";

export type ConversionData = {
  id: string;
  name: EventName;
  /** When the person joined, not when we send this. */
  occurredAt: Date;
  pageUrl: string;
  /** Already hashed. */
  externalId: string;
  fbc: string | null;
  fbp: string | null;
  ip: string | null;
  userAgent: string | null;
};

/** One entry of `data` in a Conversions API request. Meta keeps the first copy of an event_id. */
export function buildServerEvent(event: ConversionData) {
  return {
    event_name: event.name,
    event_time: Math.floor(event.occurredAt.getTime() / 1000),
    event_id: event.id,
    event_source_url: event.pageUrl,
    action_source: "website",
    // Meta asks for these in plain text, except external_id. Empty values are left out.
    user_data: {
      external_id: [event.externalId],
      client_ip_address: event.ip ?? undefined,
      client_user_agent: event.userAgent ?? undefined,
      fbc: event.fbc ?? undefined,
      fbp: event.fbp ?? undefined,
    },
  };
}
