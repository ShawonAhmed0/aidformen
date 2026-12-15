"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

import { formatCount } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export type TopicChip = { key: string; label: string; count: number };

/**
 * Chips shown on a phone before "show all": "All topics" and the first five,
 * which are the topics that have posts (the explorer lists those first).
 */
const PHONE_LIMIT = 6;

/**
 * The section's topics as chips under the page title. They wrap onto as many
 * lines as they need, so every topic is in view at once (the client asked
 * for that over a row that scrolls sideways). On a phone the full list is
 * about eleven rows, which pushes the posts a screen down, so there it starts
 * short with a button for the rest; from sm up every chip always shows.
 */
export function TopicBar({
  topics,
  value,
  onChange,
  allLabel,
  label,
  showAllLabel,
  showFewerLabel,
  total,
  locale,
}: {
  topics: TopicChip[];
  value: string | null;
  onChange: (key: string | null) => void;
  allLabel: string;
  label: string;
  /** Has `{n}` for the number of hidden topics. */
  showAllLabel: string;
  showFewerLabel: string;
  total: number;
  locale: "bn" | "en";
}) {
  const listId = useId();
  const chips: TopicChip[] = [{ key: "", label: allLabel, count: total }, ...topics];
  // The chosen topic never hides, so it isn't counted as hidden either.
  const hidden = chips.filter(
    (chip, index) => index >= PHONE_LIMIT && (chip.key || null) !== value
  ).length;
  // A topic opened from a shared link may be one of the hidden ones.
  const [expanded, setExpanded] = useState(
    () => chips.findIndex((chip) => (chip.key || null) === value) >= PHONE_LIMIT
  );

  return (
    <nav aria-label={label}>
      <ul id={listId} className="flex flex-wrap gap-2">
        {chips.map((chip, index) => {
          const key = chip.key || null;
          const active = value === key;
          return (
            <li
              key={chip.key || "all"}
              // Hidden on a phone only; the chosen topic always stays.
              className={cn(!expanded && index >= PHONE_LIMIT && !active && "max-sm:hidden")}
            >
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onChange(key)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-left text-sm font-semibold transition-ui",
                  active
                    ? "bg-brand-800 text-white shadow-sm"
                    : chip.count > 0
                      ? "bg-surface text-ink-700 ring-1 ring-ink-200 hover:bg-brand-50 hover:text-brand-800 hover:ring-brand-200"
                      : "bg-surface text-ink-500 ring-1 ring-ink-200/70 hover:text-ink-700"
                )}
              >
                {chip.label}
                {chip.count > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-2xs leading-none tabular-nums",
                      active ? "bg-white/20 text-white" : "bg-brand-50 text-brand-700"
                    )}
                  >
                    {formatCount(locale, chip.count)}
                  </span>
                )}
              </button>
            </li>
          );
        })}

        {hidden > 0 && (
          <li className="sm:hidden">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={() => setExpanded((open) => !open)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-700 transition-ui hover:bg-brand-50 hover:text-brand-800"
            >
              {expanded
                ? showFewerLabel
                : showAllLabel.replace("{n}", formatCount(locale, hidden))}
              <ChevronDown
                className={cn("size-4 transition-transform duration-200", expanded && "rotate-180")}
                aria-hidden="true"
              />
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
