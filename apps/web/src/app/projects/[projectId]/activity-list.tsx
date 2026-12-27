import type { Activity, ActivityType } from "@joinsignal/contract";
import { cn } from "cn";
import {
  Check,
  Clock,
  Eye,
  Hand,
  MousePointerClick,
  TriangleAlert,
  UserCheck,
  UserMinus,
  type LucideIcon,
} from "lucide-react";
import { timeAgo } from "@/lib/figures";

const kinds: Record<
  ActivityType,
  { icon: LucideIcon; marker?: string; describe: (event: string) => string }
> = {
  visit: { icon: Eye, describe: () => "Visited" },
  click: { icon: MousePointerClick, describe: () => "Clicked the join button" },
  request: { icon: Hand, describe: () => "Asked to join" },
  // The one solid marker, so real joins stand out from everything else.
  join: {
    icon: UserCheck,
    marker: "border-confirmed bg-confirmed text-card",
    describe: () => "Joined the channel",
  },
  leave: { icon: UserMinus, describe: () => "Left the channel" },
  event_pending: { icon: Clock, describe: (event) => `Sending a ${event} to Meta` },
  event_accepted: {
    icon: Check,
    marker: "border-confirmed text-confirmed",
    describe: (event) => `Meta accepted a ${event}`,
  },
  event_failed: {
    icon: TriangleAlert,
    marker: "border-destructive text-destructive",
    describe: (event) => `Meta didn't accept a ${event}`,
  },
};

export function ActivityList({
  activity,
  isWide = false,
}: {
  activity: Activity[];
  /** For the log page: gives the campaign its own column, and adds what Meta answered. */
  isWide?: boolean;
}) {
  const now = new Date();

  return (
    <ul className="divide-y">
      {activity.map((item) => {
        const { icon: Icon, marker, describe } = kinds[item.type];
        const event = `${item.isTest ? "test " : ""}${item.eventName}`;
        return (
          <li key={`${item.type}/${item.id}`} className="py-3">
            <div
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3",
                isWide && "lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_7rem] lg:gap-x-4",
              )}
            >
              <span
                className={cn(
                  "row-span-2 flex size-8 items-center justify-center rounded-full border",
                  marker ?? "border-input text-muted-foreground",
                  isWide && "lg:row-span-1",
                )}
                aria-hidden="true"
              >
                <Icon className="size-4" />
              </span>
              <p className={cn("text-sm", item.type === "join" && "font-medium")}>
                {describe(event)}
              </p>
              <p
                className={cn(
                  "col-start-2 truncate text-xs text-muted-foreground",
                  isWide && "lg:col-start-3 lg:text-sm",
                )}
              >
                {item.isTest ? "Sent from Setup" : (item.campaign ?? item.source ?? "No campaign")}
                {isWide && item.campaign && item.source && (
                  <span className="max-sm:hidden"> on {item.source}</span>
                )}
              </p>
              <time
                dateTime={item.at}
                title={new Date(item.at).toUTCString()}
                className={cn(
                  "col-start-3 row-span-2 row-start-1 text-right text-xs text-muted-foreground tabular-nums",
                  isWide && "lg:col-start-4 lg:row-span-1 lg:text-sm",
                )}
              >
                {timeAgo(item.at, now)}
              </time>
            </div>
            {isWide && item.response !== null && (
              <details className="mt-1 ml-11 text-xs lg:ml-12">
                <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
                  Meta&apos;s answer
                  {item.attempts !== null &&
                    item.attempts > 1 &&
                    ` after ${item.attempts} attempts`}
                </summary>
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-muted px-3 py-2 whitespace-pre-wrap wrap-anywhere">
                  {JSON.stringify(item.response, null, 2)}
                </pre>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}
