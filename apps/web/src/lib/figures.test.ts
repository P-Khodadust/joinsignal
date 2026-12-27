import type { Funnel, Retention } from "@joinsignal/contract";
import { expect, test } from "vitest";
import { buildKpis, describeFunnel, timeAgo, groupByAge } from "./figures";

const funnel = (visits: number, clicks: number, joins: number, accepted = joins): Funnel => ({
  visits,
  clicks,
  joins,
  accepted,
});
const nobody: Funnel & Retention = { ...funnel(0, 0, 0), eligible: 0, retained: 0 };

test("the funnel sentence says how far clicks overstate the result", () => {
  const { headline, detail } = describeFunnel(funnel(3693, 1812, 1027), 30);
  expect(headline).toBe("1,027 of 1,812 clicks became members");
  expect(detail).toContain("76% more");
  expect(describeFunnel(funnel(5, 1, 1), 30)).toEqual({
    headline: "1 of 1 click became a member",
    detail: "Only confirmed joins are sent to Meta.",
  });
});

test("each empty step of the funnel has its own explanation", () => {
  expect(describeFunnel(nobody, 7).headline).toBe("No visits in the last 7 days");
  expect(describeFunnel(funnel(4, 0, 0), 7).headline).toContain("nobody clicked");
  expect(describeFunnel(funnel(4, 1, 0), 7).headline).toBe(
    "1 person clicked, but nobody joined yet",
  );
});

test("figures compare with the period before", () => {
  const notes = buildKpis(
    { ...funnel(100, 50, 25, 24), eligible: 10, retained: 8 },
    { ...funnel(100, 50, 30), eligible: 10, retained: 7 },
    30,
  ).map(({ value, note }) => [value, note]);
  expect(notes).toEqual([
    ["25", "5 fewer than the 30 days before"],
    ["50%", "10 points lower than before"],
    ["96%", "1 join not accepted"],
    ["80%", "10 points higher than before"],
  ]);
});

test("a new account shows no invented percentages", () => {
  for (const { value } of buildKpis(nobody, nobody, 30).slice(1)) expect(value).toBe("–");
});

test("times are relative, and never in the future", () => {
  const now = new Date("2026-12-27T12:00:00Z");
  expect(timeAgo("2026-12-27T11:55:20Z", now)).toMatch(/^4 min/);
  expect(timeAgo("2026-12-25T11:00:00Z", now)).toMatch(/^2 days/);
  expect(timeAgo("2026-12-27T12:00:09Z", now)).toBe("now");
});

test("every event lands in exactly one age group, and empty groups are left out", () => {
  const now = new Date("2026-12-27T12:00:00Z");
  const at = (time: string) => ({ at: time });
  const lastHour = [at("2026-12-27T12:00:09Z"), at("2026-12-27T11:00:01Z")];
  const older = [at("2026-12-26T12:00:00Z")];
  expect(groupByAge([...lastHour, ...older], now)).toEqual([
    { title: "Last hour", items: lastHour },
    { title: "Older", items: older },
  ]);
  expect(groupByAge([at("2026-12-27T11:00:00Z")], now)[0]?.title).toBe("Last 24 hours");
});
