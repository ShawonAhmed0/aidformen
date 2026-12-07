/**
 * Buckets member_growth() rows (one per Dhaka day with activity) into the
 * periods a growth chart shows, filling empty days and months with zeros.
 * Pure, so it runs the same on the server and in a test.
 */

export type GrowthRow = { day: string; registrations: number; new_paid: number; dues: number };
export const growthMetrics = ["registrations", "new_paid", "dues"] as const;
export type GrowthMetric = (typeof growthMetrics)[number];
export const growthRanges = ["7", "28", "90", "365", "all"] as const;
export type GrowthRange = (typeof growthRanges)[number];

export type Bucket = { key: string; start: string; value: number };
export type GrowthSeries = {
  granularity: "day" | "month";
  buckets: Bucket[];
  total: number;
  /** Same-length period just before, for the change figure; null for "all". */
  previous: number | null;
  /** Everything before the range, so a running total starts at the right height. */
  before: number;
};

const DAY = 86_400_000;

/** Today's calendar date in Dhaka, as YYYY-MM-DD. */
export function dhakaToday(now: number = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(now));
}

/** YYYY-MM-DD shifted by whole days, computed on the calendar (no time zone involved). */
export function addDays(day: string, days: number) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY).toISOString().slice(0, 10);
}

export function buildGrowthSeries(
  rows: GrowthRow[],
  metric: GrowthMetric,
  range: GrowthRange,
  today: string = dhakaToday()
): GrowthSeries {
  const value = (row: GrowthRow) => Number(row[metric]) || 0;
  const sorted = [...rows].sort((a, b) => a.day.localeCompare(b.day));

  if (range === "all" || range === "365") {
    const first =
      range === "365"
        ? addDays(today, -364)
        : (sorted[0]?.day ?? today);
    const months: Bucket[] = [];
    let cursor = `${first.slice(0, 7)}-01`;
    const lastMonth = today.slice(0, 7);
    while (cursor.slice(0, 7) <= lastMonth) {
      months.push({ key: cursor.slice(0, 7), start: cursor, value: 0 });
      const [y, m] = cursor.split("-").map(Number);
      cursor = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    }
    let before = 0;
    let previous = 0;
    const previousStart = addDays(first, -365);
    for (const row of sorted) {
      if (row.day < first) {
        before += value(row);
        if (row.day >= previousStart) previous += value(row);
        continue;
      }
      if (row.day > today) continue;
      const bucket = months.find((b) => b.key === row.day.slice(0, 7));
      if (bucket) bucket.value += value(row);
    }
    return {
      granularity: "month",
      buckets: months,
      total: months.reduce((sum, b) => sum + b.value, 0),
      previous: range === "365" ? previous : null,
      before,
    };
  }

  const length = Number(range);
  const first = addDays(today, -(length - 1));
  const previousStart = addDays(first, -length);
  const days: Bucket[] = Array.from({ length }, (_, i) => {
    const day = addDays(first, i);
    return { key: day, start: day, value: 0 };
  });
  const index = new Map(days.map((b, i) => [b.key, i]));
  let before = 0;
  let previous = 0;
  for (const row of sorted) {
    if (row.day < first) {
      before += value(row);
      if (row.day >= previousStart) previous += value(row);
      continue;
    }
    const i = index.get(row.day);
    if (i !== undefined) days[i].value += value(row);
  }
  return {
    granularity: "day",
    buckets: days,
    total: days.reduce((sum, b) => sum + b.value, 0),
    previous,
    before,
  };
}
