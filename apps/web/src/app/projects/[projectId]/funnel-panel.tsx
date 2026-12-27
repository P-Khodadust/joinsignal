import type { Funnel } from "@joinsignal/contract";
import { cn } from "cn";
import { Panel } from "@/components/panel";
import { describeFunnel, formatCount, percent, plural } from "@/lib/figures";

/** The most important panel: how many clicks turned into members. */
export function FunnelPanel({
  funnel,
  days,
  unattributedJoins,
}: {
  funnel: Funnel;
  days: number;
  unattributedJoins: number;
}) {
  const { headline, detail } = describeFunnel(funnel, days);
  const steps = [
    { label: "Visits", count: funnel.visits, before: null, isConfirmed: false },
    { label: "Join clicks", count: funnel.clicks, before: funnel.visits, isConfirmed: false },
    { label: "Confirmed joins", count: funnel.joins, before: funnel.clicks, isConfirmed: true },
    { label: "Accepted by Meta", count: funnel.accepted, before: funnel.joins, isConfirmed: true },
  ];

  return (
    <Panel
      title={<span className="text-xl sm:text-2xl">{headline}</span>}
      description={<span className="text-base">{detail}</span>}
    >
      <ol className="mt-6 grid gap-2.5">
        {steps.map(({ label, count, before, isConfirmed }) => {
          const share = before === null ? null : percent(count, before);
          return (
            <li
              key={label}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[8.5rem_minmax(0,1fr)_7.5rem]"
            >
              <span>{label}</span>
              <span className="text-right sm:order-3">
                <b className="font-heading text-lg font-semibold">{formatCount(count)}</b>
                {share !== null && (
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    {share}%<span className="sr-only"> of the step before</span>
                  </span>
                )}
              </span>
              <span
                className="col-span-full h-6 overflow-hidden rounded-sm bg-muted sm:col-auto sm:h-7.5"
                aria-hidden="true"
              >
                <span
                  className={cn(
                    "block h-full origin-left animate-grow rounded-sm",
                    isConfirmed ? "bg-confirmed" : "bg-unconfirmed",
                  )}
                  style={{ width: `${funnel.visits === 0 ? 0 : (count / funnel.visits) * 100}%` }}
                />
              </span>
            </li>
          );
        })}
      </ol>
      {unattributedJoins > 0 && (
        <p className="mt-5 text-sm text-muted-foreground">
          {plural(unattributedJoins, "more person", "more people")} joined through your
          channel&apos;s other links. They aren&apos;t counted here or sent to Meta.
        </p>
      )}
    </Panel>
  );
}
