"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import { ArrowRight, Newspaper } from "lucide-react";

import { BandGlow } from "@/components/members/BandGlow";
import { cn } from "@/lib/utils";

/** Only what the rail draws: a resolved entry would carry the whole post. */
export type RailStory = {
  id: string;
  href: string;
  heading: string;
  cover: string | null;
  category?: string | null;
  date?: string | null;
};

const coverSizes =
  "(min-width: 1280px) 296px, (min-width: 1024px) 248px, (min-width: 640px) 50vw, 100vw";

/**
 * "Read more" beside a post: a small stage above a list of headlines. Pointing
 * at a headline (or tabbing to it) puts its cover on the stage, and the panel
 * takes on that cover's light. Where nothing can hover, the first story holds
 * the stage and the others carry their own small covers.
 *
 * Kept under about 570px tall, so that it can follow the scroll on a laptop.
 */
export function ReadMoreRail({
  stories,
  title,
  viewAll,
  viewAllLabel,
  viewAllHref,
}: {
  stories: RailStory[];
  title: string;
  /** The short words on the link, and the full ones for screen readers. */
  viewAll: string;
  viewAllLabel: string;
  viewAllHref: string;
}) {
  const [active, setActive] = useState(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ y: number; height: number } | null>(null);

  // The highlight is one element that glides, so it needs the row's place in
  // the list; the observer keeps it right when fonts load or the rail reflows.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const row = rows.current[active];
      if (row) setPill({ y: row.offsetTop, height: row.offsetHeight });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [active]);

  const shown = stories[active] ?? stories[0];

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-surface="dark"
        className="relative isolate overflow-hidden rounded-3xl bg-brand-950 p-3 shadow-xl lg:top-24 lg:[@media(min-height:42rem)]:sticky"
      >
        <BandGlow className="-z-10" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 mask-b-from-30% mask-b-to-100%"
        >
          {stories.map((story, i) =>
            story.cover ? (
              <Image
                key={story.id}
                src={story.cover}
                alt=""
                fill
                sizes={coverSizes}
                // Dimmed first: a white cover would otherwise wash out the
                // heading (measured with a pure white one).
                className={cn(
                  "scale-125 object-cover blur-3xl brightness-60 saturate-200 transition-opacity duration-700",
                  i === active ? "opacity-70" : "opacity-0"
                )}
              />
            ) : null
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pb-2 ps-2">
          <h2
            id="related-news-heading"
            className="font-display text-xl leading-snug text-white"
          >
            {title}
          </h2>
          <Link
            href={viewAllHref}
            aria-label={viewAllLabel}
            className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-100 transition-ui hover:bg-white/10 hover:text-white"
          >
            {viewAll}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:max-lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] sm:max-lg:items-center sm:max-lg:gap-4">
          {/* The same link as the highlighted headline, for a pointer only. */}
          <Link
            href={shown.href}
            tabIndex={-1}
            aria-hidden="true"
            className="relative block aspect-video overflow-hidden rounded-2xl bg-white/5 shadow-lg ring-1 ring-white/20"
          >
            {stories.map((story, i) => (
              <span
                key={story.id}
                className={cn(
                  "absolute inset-0 flex items-center justify-center text-brand-200 transition-[opacity,scale] duration-500 ease-out-soft motion-reduce:scale-100",
                  i === active ? "scale-100 opacity-100" : "scale-108 opacity-0"
                )}
              >
                {story.cover ? (
                  // Whole, never cropped: a headline is printed across most.
                  <Image
                    src={story.cover}
                    alt=""
                    fill
                    sizes={coverSizes}
                    className="object-contain"
                  />
                ) : (
                  <Newspaper className="size-10" />
                )}
              </span>
            ))}
          </Link>

          <ul ref={list} className="relative">
            {pill && (
              <motion.li
                aria-hidden="true"
                role="presentation"
                className="absolute inset-x-0 top-0 rounded-2xl bg-white/12 ring-1 ring-white/15"
                initial={false}
                animate={pill}
                transition={{ type: "spring", stiffness: 420, damping: 38 }}
              />
            )}
            {stories.map((story, i) => {
              const on = i === active;
              return (
                <li
                  key={story.id}
                  ref={(el) => {
                    rows.current[i] = el;
                  }}
                  className="relative"
                >
                  <Link
                    href={story.href}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setActive(i);
                    }}
                    onFocus={() => setActive(i)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-3 py-2",
                      on && !pill && "bg-white/12"
                    )}
                  >
                    {i > 0 && (
                      <span className="relative hidden aspect-video w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/5 text-brand-200 ring-1 ring-white/20 max-sm:flex [@media(hover:none)]:flex">
                        {story.cover ? (
                          <Image
                            src={story.cover}
                            alt=""
                            fill
                            sizes="96px"
                            className="object-contain"
                          />
                        ) : (
                          <Newspaper className="size-5" aria-hidden="true" />
                        )}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      {/* No `block` beside a line clamp: it switches the clamp off. */}
                      <span
                        className={cn(
                          "line-clamp-2 font-display text-sm leading-snug font-semibold transition-ui",
                          on ? "text-white" : "text-brand-100"
                        )}
                      >
                        {story.heading}
                      </span>
                      {/* A long topic gives way to the date, and leaves
                          altogether where the row has a cover of its own. */}
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-200">
                        {story.category && (
                          <span
                            className={cn(
                              "flex min-w-0 gap-1.5",
                              i > 0 && "max-sm:hidden [@media(hover:none)]:hidden"
                            )}
                          >
                            <span className="truncate">{story.category}</span>
                            {story.date && <span aria-hidden="true">·</span>}
                          </span>
                        )}
                        {story.date && <span className="shrink-0">{story.date}</span>}
                        <ArrowRight
                          aria-hidden="true"
                          className={cn(
                            "ms-auto size-4 shrink-0 text-white transition-[opacity,translate] duration-200",
                            on ? "opacity-100" : "-translate-x-1.5 opacity-0"
                          )}
                        />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
}

/** Stand-in on the same navy panel, so loading never flashes from white. */
export function ReadMoreRailSkeleton() {
  return (
    <div className="rounded-3xl bg-brand-950 p-3 shadow-xl">
      <div className="motion-safe:animate-pulse">
        <div className="mx-2 mt-2 h-6 w-28 rounded-full bg-white/10" />
        <div className="mt-5 aspect-video rounded-2xl bg-white/10" />
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="space-y-2 px-3 py-3">
            <div className="h-3 rounded-full bg-white/10" />
            <div className="h-3 w-2/3 rounded-full bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
