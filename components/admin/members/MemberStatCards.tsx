"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { animate, motion, MotionConfig, useReducedMotion } from "motion/react";
import {
  ArrowDownRight,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BellRing,
  Hourglass,
  Inbox,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Sparkline, type SparkPoint } from "@/components/admin/Sparkline";
import { cn } from "@/lib/utils";

export type StatChip = {
  label: string;
  tone: "up" | "down" | "warning" | "success" | "neutral" | "brand";
};

export type MemberStat = {
  id:
    | "total"
    | "pending"
    | "growth"
    | "dues"
    | "received"
    | "accepted"
    | "waiting"
    | "renewals";
  label: string;
  value: number;
  /** How the figure is written: a plain count, or taka. */
  format: "number" | "taka";
  href: string;
  /** One line under the figure. */
  note?: string;
  chips?: StatChip[];
  trend?: { kind: "line" | "columns"; points: SparkPoint[] };
  /** Waiting work: the card takes the warning colours. */
  alert?: boolean;
};

const icons: Record<MemberStat["id"], LucideIcon> = {
  total: Users,
  pending: Inbox,
  growth: TrendingUp,
  dues: Wallet,
  received: ArrowDownToLine,
  accepted: BadgeCheck,
  waiting: Hourglass,
  renewals: BellRing,
};

const chipTone: Record<StatChip["tone"], string> = {
  up: "bg-success-soft text-success",
  down: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning ring-1 ring-warning-line",
  success: "bg-success-soft text-success",
  neutral: "bg-ink-100 text-ink-700",
  brand: "bg-brand-50 text-brand-800",
};

const EASE = [0.2, 0, 0, 1] as const;

/** Counts up to the figure once, in the admin's numerals. The server sends the final figure, hidden until the card fades in. */
function CountUp({
  value,
  format,
  locale,
}: {
  value: number;
  format: MemberStat["format"];
  locale: "bn" | "en";
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();
  const write = (n: number) =>
    format === "taka"
      ? `৳${Math.round(n).toLocaleString(locale === "bn" ? "bn-BD" : "en-IN")}`
      : Math.round(n).toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const shown = write(value);

  useEffect(() => {
    // Written into React's own text node, so a later figure from the server still lands in it.
    const text = ref.current?.firstChild;
    if (!text) return;
    if (still || value === 0) {
      text.nodeValue = shown;
      return;
    }
    const controls = animate(0, value, {
      duration: 0.9,
      ease: EASE,
      onUpdate: (n) => {
        text.nodeValue = write(n);
      },
    });
    return () => controls.stop();
    // `write` only reads format and locale, which `shown` already follows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, shown, still]);

  return (
    <span ref={ref} className="tabular-nums">
      {shown}
    </span>
  );
}

/**
 * The four figures the page opens on. Each is a link into the view behind it.
 * Everything here is counted on the server; this only lays it out and brings
 * it in.
 */
export function MemberStatCards({
  stats,
  locale,
  open,
}: {
  stats: MemberStat[];
  locale: "bn" | "en";
  open: string;
}) {
  return (
    <MotionConfig reducedMotion="user">
      {/* Columns follow the room the page has, not the window: the sidebar opens and folds. */}
      <div className="@container">
        <ul className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @5xl:grid-cols-4">
          {stats.map((stat, i) => {
            const Icon = icons[stat.id];
            const delay = i * 0.07;
            return (
              <motion.li
                key={stat.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay, ease: EASE }}
              >
                <Link
                  href={stat.href}
                  className={cn(
                    "group relative flex h-full min-h-44 flex-col overflow-hidden rounded-2xl border bg-surface p-5 shadow-xs transition-ui hover:-translate-y-0.5 hover:shadow-md",
                    stat.alert
                      ? "border-warning-line hover:border-warning"
                      : "border-ink-200 hover:border-brand-300",
                  )}
                >
                  {/* A wash of the card's colour from its top corner; the figure sits clear of it. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute -top-16 -right-16 size-40 rounded-full blur-2xl",
                      stat.alert ? "bg-warning-soft" : "bg-brand-50",
                    )}
                  />
                  <span className="relative flex items-start justify-between gap-3">
                    <span className="text-sm font-medium text-ink-600">
                      {stat.label}
                    </span>
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-xl",
                        stat.alert
                          ? "bg-warning-soft text-warning ring-1 ring-warning-line"
                          : "bg-brand-50 text-brand-700",
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                  </span>

                  <span className="relative -mt-1 font-display text-4xl leading-tight text-ink-900">
                    <CountUp
                      value={stat.value}
                      format={stat.format}
                      locale={locale}
                    />
                  </span>

                  {stat.chips && stat.chips.length > 0 && (
                    <span className="relative mt-2 flex flex-wrap gap-1.5">
                      {stat.chips.map((chip) => (
                        <span
                          key={chip.label}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-2xs font-semibold",
                            chipTone[chip.tone],
                          )}
                        >
                          {chip.tone === "up" && (
                            <ArrowUpRight
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {chip.tone === "down" && (
                            <ArrowDownRight
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {chip.label}
                        </span>
                      ))}
                    </span>
                  )}
                  {stat.note && (
                    <span className="relative mt-2 text-xs text-ink-600">
                      {stat.note}
                    </span>
                  )}

                  <span className="relative mt-auto block pt-4">
                    {stat.trend ? (
                      <Sparkline
                        kind={stat.trend.kind}
                        points={stat.trend.points}
                        delay={delay + 0.25}
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                        {open}
                        <ArrowRight
                          className="size-4 transition-ui group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    )}
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </MotionConfig>
  );
}
