import { REPORT_DAYS, type Report, type ReportDays } from "@joinsignal/contract";
import Link from "next/link";
import { segmentedGroup, segmentedItem } from "@/components/segmented";
import { getFromApi } from "@/lib/api";

type Query = Record<string, string | string[] | undefined>;

export const readPeriod = (query: Query): ReportDays =>
  REPORT_DAYS.find((days) => String(days) === query.days) ?? 30;

export const getReport = (projectId: string, days: ReportDays) =>
  getFromApi<Report>(`/api/projects/${encodeURIComponent(projectId)}/report?days=${days}`);

export function PeriodPicker({ days: current }: { days: ReportDays }) {
  return (
    <nav aria-label="Period" className={segmentedGroup}>
      {REPORT_DAYS.map((days) => (
        <Link
          key={days}
          href={`?days=${days}`}
          scroll={false}
          aria-current={days === current ? "true" : undefined}
          className={segmentedItem}
        >
          {days} days
        </Link>
      ))}
    </nav>
  );
}
