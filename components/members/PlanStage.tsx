"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";

import type { MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

/**
 * Which plan page was on screen last. Module state lives through client-side
 * navigation, so the next plan page knows which way the visitor moved.
 */
let lastShown: number | null = null;

type Rect = { x: number; y: number; width: number; height: number };

/** A soft light behind the card, in the colour of its metal. */
const halo: Record<MemberPlan, string> = {
  free: "from-brand-300/30",
  general: "from-brand-500/40",
  lifetime: "from-gold-300/45",
};

const ease = [0.2, 0, 0, 1] as const;

/**
 * The top of a plan's page: the switch between the three, then the text and
 * the sample card. Moving to another plan slides it all in from that side,
 * the card swinging round as it comes, and the switch's highlight glides
 * across; on a first visit everything rises into place. Visitors who ask for
 * less motion get plain fades (MotionConfig "user").
 */
export function PlanStage({
  plan,
  index,
  options,
  switchLabel,
  copy,
  card,
  caption,
}: {
  plan: MemberPlan;
  index: number;
  options: { href: string; label: string }[];
  switchLabel: string;
  /** The text column, one node per line, so the lines can arrive one after another. */
  copy: React.ReactNode[];
  card: React.ReactNode;
  caption: string;
}) {
  const [from] = useState(() => lastShown);
  useEffect(() => {
    lastShown = index;
  }, [index]);
  const dir = from === null || from === index ? 0 : index > from ? 1 : -1;

  return (
    <MotionConfig reducedMotion="user">
      <Switcher
        options={options}
        current={index}
        from={from}
        label={switchLabel}
      />

      <div className="mt-8 grid items-center gap-10 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-14">
        <div>
          {copy.map((line, i) => (
            <motion.div
              key={i}
              initial={{
                opacity: 0,
                x: dir * 48,
                y: dir === 0 ? 18 : 0,
                filter: "blur(8px)",
              }}
              animate={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.55, delay: 0.06 + i * 0.07, ease }}
            >
              {line}
            </motion.div>
          ))}
        </div>

        <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
          <motion.div
            aria-hidden="true"
            className={cn(
              "absolute -inset-10 -z-10 rounded-full bg-radial to-transparent to-70%",
              halo[plan],
            )}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.1, ease }}
          />
          <motion.div
            style={{ transformPerspective: 1200 }}
            initial={{
              opacity: 0,
              x: dir * 160,
              y: dir === 0 ? 40 : 0,
              rotateY: dir * -38,
              rotateZ: dir * 5,
              scale: 0.88,
            }}
            animate={{
              opacity: 1,
              x: 0,
              y: 0,
              rotateY: 0,
              rotateZ: 0,
              scale: 1,
            }}
            transition={{
              type: "spring",
              stiffness: 120,
              damping: 17,
              mass: 0.9,
              opacity: { duration: 0.35 },
            }}
          >
            <div className="motion-safe:animate-card-float">{card}</div>
          </motion.div>
          <motion.figcaption
            className="mt-5 text-center text-xs text-brand-200"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
          >
            {caption}
          </motion.figcaption>
        </figure>
      </div>
    </MotionConfig>
  );
}

/**
 * The three plans as one control. The white highlight is drawn once measured,
 * starting from the plan the visitor came from; until then (and without
 * script) the current link carries its own white background.
 */
function Switcher({
  options,
  current,
  from,
  label,
}: {
  options: { href: string; label: string }[];
  current: number;
  from: number | null;
  label: string;
}) {
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState<{ start: Rect; end: Rect } | null>(null);

  useLayoutEffect(() => {
    const rect = (i: number): Rect | null => {
      const el = links.current[i];
      return el
        ? {
            x: el.offsetLeft,
            y: el.offsetTop,
            width: el.offsetWidth,
            height: el.offsetHeight,
          }
        : null;
    };
    const end = rect(current);
    if (!end) return;
    setPill({ start: (from !== null && rect(from)) || end, end });
    // The links reflow with the window (a grid on phones, a row from sm).
    const follow = () => {
      const next = rect(current);
      if (next) setPill((old) => (old ? { ...old, end: next } : old));
    };
    window.addEventListener("resize", follow);
    return () => window.removeEventListener("resize", follow);
  }, [current, from]);

  return (
    <nav
      aria-label={label}
      className="relative mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-white/10 p-1 ring-1 ring-white/15 sm:flex sm:w-fit sm:rounded-full"
    >
      {pill && (
        <motion.span
          aria-hidden="true"
          className="absolute top-0 left-0 rounded-xl bg-white shadow-sm sm:rounded-full"
          initial={pill.start}
          animate={pill.end}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        />
      )}
      {options.map((option, i) => (
        <Link
          key={option.href}
          ref={(el) => {
            links.current[i] = el;
          }}
          href={option.href}
          aria-current={i === current ? "page" : undefined}
          className={cn(
            "relative inline-flex min-h-11 items-center justify-center rounded-xl px-2 py-1 text-center text-sm leading-tight font-medium transition-ui sm:rounded-full sm:px-4 sm:whitespace-nowrap",
            i === current
              ? "text-brand-950"
              : "text-brand-100 hover:bg-white/10 hover:text-white",
            i === current && !pill && "bg-white shadow-sm",
          )}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
