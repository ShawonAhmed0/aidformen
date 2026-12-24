"use client";

import { useId } from "react";
import { motion, MotionConfig } from "motion/react";

import { cn } from "@/lib/utils";

export type SparkPoint = {
  /** The period in words, for the hover title ("March 2026"). */
  name: string;
  value: number;
  /** The value as shown ("৳১,২০০", "১২"). */
  display: string;
};

const W = 120;
const H = 36;
const EASE = [0.2, 0, 0, 1] as const;

/**
 * A stat card's small trend: a line for a running total, columns for amounts
 * per period. No axes; each period has a hover title, and the whole carries
 * one spoken summary, since the card's figure is what is read first. The line
 * draws itself and the columns rise once, on load; not at all for visitors
 * who ask for less motion.
 */
export function Sparkline({
  points,
  kind,
  label,
  delay = 0,
  className,
}: {
  points: SparkPoint[];
  kind: "line" | "columns";
  /** Spoken summary; without one the line is decoration beside a figure that says it. */
  label?: string;
  /** Seconds to wait, so the chart follows its card in. */
  delay?: number;
  className?: string;
}) {
  const gradient = useId();
  if (points.length < 2) return null;
  const max = Math.max(...points.map((p) => p.value), 1);
  const step = W / points.length;
  const y = (v: number) => H - 2 - (v / max) * (H - 6);
  const line = points
    .map((p, i) => `${i ? "L" : "M"}${(i + 0.5) * step} ${y(p.value)}`)
    .join(" ");
  const last = points[points.length - 1];

  return (
    <MotionConfig reducedMotion="user">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className={cn("h-9 w-full overflow-visible", className)}
      >
        {kind === "line" ? (
          <>
            <defs>
              {/* Stops take a class, not var() in a style: Tailwind only emits a token some class uses. */}
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0"
                  stopOpacity={0.28}
                  className="[stop-color:var(--color-brand-500)]"
                />
                <stop
                  offset="1"
                  stopOpacity={0}
                  className="[stop-color:var(--color-brand-500)]"
                />
              </linearGradient>
            </defs>
            <motion.path
              d={`${line} L${(points.length - 0.5) * step} ${H} L${0.5 * step} ${H} Z`}
              fill={`url(#${gradient})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: delay + 0.5, ease: EASE }}
            />
            {/* Wiped in from the left by a clip. Animating pathLength would cut the
                line short: its dashes are measured in screen pixels once the
                stroke is non-scaling. */}
            <clipPath id={`${gradient}-wipe`}>
              <motion.rect
                x={0}
                y={-4}
                height={H + 8}
                initial={{ width: 0 }}
                animate={{ width: W }}
                transition={{ duration: 0.9, delay, ease: EASE }}
              />
            </clipPath>
            <path
              d={line}
              fill="none"
              vectorEffect="non-scaling-stroke"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              clipPath={`url(#${gradient}-wipe)`}
              className="stroke-brand-600"
            />
            {/* Where the line stands today. A circle would stretch with the box, so it is a dot of the stroke. */}
            <motion.path
              d={`M${(points.length - 0.5) * step} ${y(last.value)} h0.001`}
              vectorEffect="non-scaling-stroke"
              strokeWidth={7}
              strokeLinecap="round"
              className="stroke-brand-700"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay: delay + 0.85 }}
            />
          </>
        ) : (
          points.map((p, i) => (
            <motion.rect
              key={i}
              x={i * step + step * 0.18}
              width={step * 0.64}
              y={p.value ? y(p.value) : H - 1}
              height={p.value ? H - y(p.value) : 1}
              rx={0.8}
              className={p.value ? "fill-brand-500" : "fill-ink-200"}
              style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{
                duration: 0.45,
                delay: delay + (i / points.length) * 0.45,
                ease: EASE,
              }}
            />
          ))
        )}
        {points.map((p, i) => (
          <rect
            key={`hit-${i}`}
            x={i * step}
            width={step}
            y={0}
            height={H}
            fill="transparent"
          >
            <title>{`${p.name}: ${p.display}`}</title>
          </rect>
        ))}
      </svg>
    </MotionConfig>
  );
}
