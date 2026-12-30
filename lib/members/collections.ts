/**
 * The collections page's figures, from payment_days() rows (one per Dhaka day,
 * method and status). Pure, so it runs the same on the server and in a test.
 *
 * Every amount is counted on the day the payment was sent in, whatever was
 * decided about it later: a day's accepted and waiting add up to what came in.
 * (The growth page counts dues on the day they were accepted instead.)
 */

import { paymentMethods, type PaymentMethod, type PaymentStatus } from "@/lib/types/members";
import { addDays, dhakaToday } from "./growth";

export type PaymentDayRow = {
  day: string;
  method: PaymentMethod;
  status: PaymentStatus;
  payments: number;
  amount: number;
};

export const WINDOW_DAYS = 7;

export type CollectionFilters = {
  /** Last day of the seven shown. */
  to: string;
  /** One of the seven, when a column was clicked. */
  day: string;
  method: PaymentMethod | "";
};

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const realDay = (value: string) => DAY_PATTERN.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && addDays(value, 0) === value;

export function parseCollectionFilters(
  params: Record<string, string | string[] | undefined>,
  today: string = dhakaToday()
): CollectionFilters {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const to = one("to");
  const end = realDay(to) && to <= today ? to : today;
  const day = one("day");
  const method = one("method");
  return {
    to: end,
    day: realDay(day) && day <= end && day > addDays(end, -WINDOW_DAYS) ? day : "",
    method: (paymentMethods as readonly string[]).includes(method) ? (method as PaymentMethod) : "",
  };
}

export function collectionQuery(filters: CollectionFilters, today: string = dhakaToday()) {
  const params = new URLSearchParams();
  if (filters.to !== today) params.set("to", filters.to);
  if (filters.day) params.set("day", filters.day);
  if (filters.method) params.set("method", filters.method);
  return params.toString();
}

type Sum = { amount: number; payments: number };
export type CollectionDay = { day: string; approved: Sum; pending: Sum; rejected: Sum; received: Sum };

const none = (): Sum => ({ amount: 0, payments: 0 });

/** One entry per day of the window, plus the day before it for the change figure. */
export function buildCollectionDays(rows: PaymentDayRow[], to: string, method: PaymentMethod | ""): CollectionDay[] {
  const days = Array.from({ length: WINDOW_DAYS + 1 }, (_, i): CollectionDay => ({
    day: addDays(to, i - WINDOW_DAYS),
    approved: none(),
    pending: none(),
    rejected: none(),
    received: none(),
  }));
  const index = new Map(days.map((d) => [d.day, d]));
  for (const row of rows) {
    const day = index.get(row.day);
    if (!day || (method && row.method !== method)) continue;
    const add = (sum: Sum) => {
      sum.amount += Number(row.amount) || 0;
      sum.payments += Number(row.payments) || 0;
    };
    add(day[row.status]);
    // A returned payment never counted as money in.
    if (row.status !== "rejected") add(day.received);
  }
  return days;
}

/** What each way of paying brought in over the days given, biggest first. */
export function methodTotals(rows: PaymentDayRow[], days: readonly string[]) {
  const wanted = new Set(days);
  const totals = new Map<PaymentMethod, Sum>();
  for (const row of rows) {
    if (row.status === "rejected" || !wanted.has(row.day)) continue;
    const sum = totals.get(row.method) ?? none();
    sum.amount += Number(row.amount) || 0;
    sum.payments += Number(row.payments) || 0;
    totals.set(row.method, sum);
  }
  return [...totals].map(([method, sum]) => ({ method, ...sum })).sort((a, b) => b.amount - a.amount);
}
