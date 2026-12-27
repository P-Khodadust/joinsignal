import type { Activity, ActivityType } from "@joinsignal/contract";
import { cn } from "cn";
import {
  CircleCheck,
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

const CONFIRMED = "text-confirmed";

const kinds: Record<
  ActivityType,
  { icon: LucideIcon; color?: string; describe: (event: string) => string }
> = {
  visit: { icon: Eye, describe: () => "Visited" },
  click: { icon: MousePointerClick, describe: () => "Clicked the join button" },
  request: { icon: Hand, describe: () => "Asked to join" },
  join: { icon: UserCheck, color: CONFIRMED, describe: () => "Joined the channel" },
  leave: { icon: UserMinus, describe: () => "Left the channel" },
  event_pending: { icon: Clock, describe: (event) => `Sending a ${event} to Meta` },
  event_accepted: {
    icon: CircleCheck,
    color: CONFIRMED,
    describe: (event) => `Meta accepted a ${event}`,
  },
  event_failed: {
    icon: TriangleAlert,
    color: "text-destructive",
    describe: (event) => `Meta didn't accept a ${event}`,
  },
};

export function ActivityList({
  activity,
  withDetails = false,
}: {
  activity: Activity[];
  /** Adds what Meta answered. */
  withDetails?: boolean;
}) {
  const now = new Date();

  return (
    <ul className="mt-2 divide-y">
      {activity.map((item) => {
        const { icon: Icon, color, describe } = kinds[item.type];
        const event = `${item.isTest ? "test " : ""}${item.eventName}`;
        return (
          <li key={`${item.type}/${item.id}`} className="py-2.5">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3">
              <Icon className={cn("size-4.5", color ?? "text-unconfirmed")} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm">{describe(event)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.isTest
                    ? "Sent from Setup"
                    : (item.campaign ?? item.source ?? "No campaign")}
                </p>
              </div>
              <time
                dateTime={item.at}
                title={new Date(item.at).toUTCString()}
                className="text-xs text-muted-foreground tabular-nums"
              >
                {timeAgo(item.at, now)}
              </time>
            </div>
            {withDetails && item.response !== null && (
              <details className="mt-1.5 ml-7.5 text-xs">
                <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
                  Meta&apos;s answer
                  {item.attempts !== null &&
                    item.attempts > 1 &&
                    ` after ${item.attempts} attempts`}
                </summary>
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-muted px-3 py-2 font-sans whitespace-pre-wrap wrap-anywhere">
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
