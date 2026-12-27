import type { Funnel, Retention } from "@joinsignal/contract";

export const formatCount = (value: number) => value.toLocaleString("en-US");

/** "1 click", "2 clicks". */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${formatCount(count)} ${count === 1 ? one : many}`;

/** Whole percent, or null when there is nothing to divide by. */
export const percent = (part: number, whole: number) =>
  whole === 0 ? null : Math.round((part / whole) * 100);

export const formatPercent = (value: number | null) => (value === null ? "–" : `${value}%`);

/** The funnel in one sentence, and what it means. */
export function describeFunnel(funnel: Funnel, days: number) {
  const { visits, clicks, joins } = funnel;
  if (visits === 0) {
    return {
      headline: `No visits in the last ${days} days`,
      detail: "Pick a longer period, or check that your ads lead to a page with the snippet.",
    };
  }
  if (clicks === 0) {
    return {
      headline: `${plural(visits, "visit")}, but nobody clicked the join button`,
      detail: "Check that the button uses your join link from the Setup page.",
    };
  }
  if (joins === 0) {
    return {
      headline: `${plural(clicks, "person", "people")} clicked, but nobody joined yet`,
      detail: "Counting button clicks would have reported every one of them as a result.",
    };
  }
  const extra = percent(clicks - joins, joins);
  return {
    headline: `${formatCount(joins)} of ${plural(clicks, "click")} became ${joins === 1 ? "a member" : "members"}`,
    detail: extra
      ? `Counting button clicks would have reported ${extra}% more results than you got. Only confirmed joins are sent to Meta.`
      : "Only confirmed joins are sent to Meta.",
  };
}

export type Kpi = { label: string; value: string; note: string };

export function buildKpis(
  current: Funnel & Retention,
  previous: Funnel & Retention,
  days: number,
): Kpi[] {
  const notAccepted = current.joins - current.accepted;
  return [
    {
      label: "Confirmed joins",
      value: formatCount(current.joins),
      note:
        previous.visits === 0
          ? "Nothing to compare with yet"
          : compare(current.joins - previous.joins, (difference) => formatCount(difference), {
              more: "more",
              less: "fewer",
              end: `than the ${days} days before`,
              same: `Same as the ${days} days before`,
            }),
    },
    {
      label: "Clicks that joined",
      value: formatPercent(percent(current.joins, current.clicks)),
      note: comparePoints(
        percent(current.joins, current.clicks),
        percent(previous.joins, previous.clicks),
      ),
    },
    {
      label: "Accepted by Meta",
      value: formatPercent(percent(current.accepted, current.joins)),
      note:
        current.joins === 0
          ? "Starts with the first join"
          : notAccepted === 0
            ? "Every confirmed join"
            : `${plural(notAccepted, "join")} not accepted`,
    },
    {
      label: "Stayed 7 days",
      value: formatPercent(percent(current.retained, current.eligible)),
      note:
        current.eligible === 0
          ? "Known a week after the first join"
          : comparePoints(
              percent(current.retained, current.eligible),
              percent(previous.retained, previous.eligible),
            ),
    },
  ];
}

function comparePoints(now: number | null, before: number | null): string {
  if (now === null || before === null) return "Nothing to compare with yet";
  return compare(now - before, (points) => plural(points, "point"), {
    more: "higher",
    less: "lower",
    end: "than before",
    same: "Same as before",
  });
}

function compare(
  difference: number,
  format: (difference: number) => string,
  words: { more: string; less: string; end: string; same: string },
): string {
  if (difference === 0) return words.same;
  return `${format(Math.abs(difference))} ${difference > 0 ? words.more : words.less} ${words.end}`;
}

const UNITS = [
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
] as const;

/** "5 minutes ago". The same in every time zone, so the server can write it. */
export function timeAgo(at: string, now: Date): string {
  const seconds = Math.max(0, Math.round((now.getTime() - Date.parse(at)) / 1000));
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? UNITS[3];
  return new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" }).format(
    -Math.floor(seconds / size),
    unit,
  );
}

/** Under headings that are true in every time zone. Empty groups are left out. */
export function groupByAge<T extends { at: string }>(items: T[], now: Date) {
  const hoursAgo = ({ at }: T) => (now.getTime() - Date.parse(at)) / 3_600_000;
  return [
    { title: "Last hour", items: items.filter((item) => hoursAgo(item) < 1) },
    {
      title: "Last 24 hours",
      items: items.filter((item) => hoursAgo(item) >= 1 && hoursAgo(item) < 24),
    },
    { title: "Older", items: items.filter((item) => hoursAgo(item) >= 24) },
  ].filter((group) => group.items.length > 0);
}
