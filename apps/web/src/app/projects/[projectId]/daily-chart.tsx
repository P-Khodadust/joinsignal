"use client";

import type { Report } from "@joinsignal/contract";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCount } from "@/lib/figures";

// The report's days are UTC days.
const shortDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const tick = { fill: "var(--muted-foreground)" };
const formatDay = (date: string) => shortDay.format(new Date(date));

/** Joins are a part of the day's visits, so they fill the same bar from below. */
export function DailyChart({ daily }: { daily: Report["daily"] }) {
  const data = daily.map((day) => ({ ...day, others: day.visits - day.joins }));

  return (
    <>
      <div className="mt-1.5 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-unconfirmed/55" />
          Visits
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-confirmed" />
          Of those, joined
        </span>
      </div>
      <ChartContainer
        config={{}}
        className="mt-4 aspect-auto min-h-56 w-full flex-1 rounded-sm has-focus-visible:ring-2 has-focus-visible:ring-ring"
      >
        <BarChart data={data} accessibilityLayer margin={{ left: 0, right: 12, top: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={tick}
            minTickGap={36}
          />
          <YAxis
            width="auto"
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tick={tick}
            tickFormatter={formatCount}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const day = payload?.[0]?.payload as Report["daily"][number] | undefined;
              if (!active || !day) return null;
              return (
                <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg">
                  <p className="text-xs text-muted-foreground">{formatDay(day.date)}</p>
                  <p>
                    <b className="font-semibold">{formatCount(day.visits)}</b> visits
                  </p>
                  <p>
                    <b className="font-semibold">{formatCount(day.joins)}</b> joined
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="joins"
            stackId="day"
            fill="var(--confirmed)"
            maxBarSize={20}
            radius={2}
            isAnimationActive={false}
          />
          <Bar
            dataKey="others"
            stackId="day"
            fill="var(--unconfirmed)"
            fillOpacity={0.55}
            maxBarSize={20}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
          Show as a table
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <Table aria-label="Visits and joins per day">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Day</TableHead>
                <TableHead scope="col" className="text-right">
                  Visits
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Joined
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daily.toReversed().map(({ date, visits, joins }) => (
                <TableRow key={date}>
                  <TableCell className="py-1.5">{formatDay(date)}</TableCell>
                  <TableCell className="py-1.5 text-right">{formatCount(visits)}</TableCell>
                  <TableCell className="py-1.5 text-right">{formatCount(joins)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </>
  );
}
