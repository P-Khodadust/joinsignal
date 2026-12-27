import type { CampaignRow } from "@joinsignal/contract";
import { cn } from "cn";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCount, formatPercent, percent } from "@/lib/figures";

// Browsers lose row borders under a sticky column, so here the cells draw the lines.
const scrolling =
  "min-w-160 border-separate border-spacing-0 [&_td]:border-b [&_th]:border-b [&_tbody_tr:last-child>*]:border-b-0";
// Stays in view while the figures scroll sideways.
const sticky = "sticky left-0 min-w-32 bg-card";

export function CampaignTable({
  campaigns,
  isSummary = false,
}: {
  campaigns: CampaignRow[];
  /** Keeps only the figures that matter most when there is little room. */
  isSummary?: boolean;
}) {
  if (campaigns.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        No visits in this period, so there are no campaigns to compare.
      </p>
    );
  }

  const extra = isSummary ? "hidden @2xl:table-cell" : undefined;
  const headings = [
    { label: "Visits", className: extra },
    { label: "Clicks" },
    { label: "Joins" },
    { label: "Clicks that joined" },
    { label: "Accepted by Meta", className: extra },
    { label: "Stayed 7 days" },
  ];

  return (
    <div className="@container mt-2">
      <Table aria-label="Campaigns" className={isSummary ? undefined : scrolling}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className={cn("h-auto py-2 align-bottom", !isSummary && sticky)}>
              Campaign
            </TableHead>
            {headings.map(({ label, className }) => (
              <TableHead
                key={label}
                scope="col"
                className={cn(
                  "h-auto px-2 py-2 text-right align-bottom whitespace-normal sm:px-3",
                  className,
                )}
              >
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {campaigns.map((row) => {
            const joined = percent(row.joins, row.clicks);
            return (
              <TableRow key={`${row.source}/${row.campaign}`}>
                <TableHead
                  scope="row"
                  className={cn(
                    "h-auto py-3 text-sm whitespace-normal text-foreground",
                    !isSummary && sticky,
                  )}
                >
                  <span className="block wrap-break-word">
                    {row.campaign ?? "No campaign name"}
                  </span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {row.source ?? "No utm_source"}
                  </span>
                </TableHead>
                <TableCell className={cn("text-right", extra)}>{formatCount(row.visits)}</TableCell>
                <TableCell className="px-2 text-right sm:px-3">{formatCount(row.clicks)}</TableCell>
                <TableCell className="px-2 text-right sm:px-3 font-semibold">
                  {formatCount(row.joins)}
                </TableCell>
                <TableCell className="px-2 sm:px-3">
                  <span className="flex items-center justify-end gap-2.5">
                    <span
                      className="hidden h-2 w-18 overflow-hidden rounded-sm bg-muted @2xl:block"
                      aria-hidden="true"
                    >
                      <span
                        className="block h-full rounded-sm bg-confirmed"
                        style={{ width: `${joined ?? 0}%` }}
                      />
                    </span>
                    <span className="w-9 text-right">{formatPercent(joined)}</span>
                  </span>
                </TableCell>
                <TableCell className={cn("text-right", extra)}>
                  {formatCount(row.accepted)}
                </TableCell>
                <TableCell className="px-2 text-right sm:px-3">
                  {formatPercent(percent(row.retained, row.eligible))}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
