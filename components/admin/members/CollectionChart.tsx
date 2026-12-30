import Link from "next/link";

import { cn } from "@/lib/utils";

export type CollectionColumn = {
  day: string;
  /** Under the column: "Mon 28". */
  label: string;
  /** In the tooltip and the table: "Monday 28 December". */
  name: string;
  accepted: number;
  waiting: number;
  href: string;
  selected: boolean;
};

/** A round amount at or above `n`, whose half is round too: one large donation shouldn't leave half the chart empty. */
function niceCeil(n: number) {
  if (n <= 100) return 100;
  const power = 10 ** Math.floor(Math.log10(n));
  return ([1, 2, 3, 4, 5, 6, 8, 10].find((m) => m * power >= n) ?? 10) * power;
}

/**
 * Seven days of money sent in: accepted at the bottom, still waiting on top.
 * Each column is a link that narrows the page to its day. Server-rendered;
 * the tooltip is CSS, and the table under it holds every figure.
 */
export function CollectionChart({
  columns,
  format,
  copy,
}: {
  columns: CollectionColumn[];
  format: (n: number) => string;
  copy: { accepted: string; waiting: string; total: string; day: string; table: string; empty: string };
}) {
  const peak = Math.max(...columns.map((c) => c.accepted + c.waiting));
  const max = niceCeil(peak);

  return (
    <div className="@container">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-700">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-[3px] bg-brand-600" aria-hidden="true" />
          {copy.accepted}
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-[3px] bg-ochre-500" aria-hidden="true" />
          {copy.waiting}
        </li>
      </ul>

      <div className="relative ms-14 mt-8 h-48">
        {[0, 0.5, 1].map((share) => (
          <div
            key={share}
            className="pointer-events-none absolute inset-x-0 border-t border-ink-200"
            style={{ bottom: `${share * 100}%` }}
          >
            <span className="absolute -left-2 -translate-x-full -translate-y-1/2 text-2xs whitespace-nowrap tabular-nums text-ink-600">
              {format(max * share)}
            </span>
          </div>
        ))}
        {peak === 0 && (
          <p className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-ink-600">{copy.empty}</p>
        )}
        <div className="absolute inset-0 flex">
          {columns.map((c, i) => {
            const total = c.accepted + c.waiting;
            return (
              <Link
                key={c.day}
                href={c.href}
                scroll={false}
                aria-current={c.selected ? "true" : undefined}
                aria-label={`${c.name}: ${copy.accepted} ${format(c.accepted)}, ${copy.waiting} ${format(c.waiting)}`}
                className={cn(
                  "group relative flex h-full flex-1 flex-col items-center justify-end rounded-t-lg px-1 transition-ui hover:bg-brand-50/70",
                  c.selected && "bg-brand-50"
                )}
              >
                {total > 0 && (
                  // Beside a single large donation the other days are slivers, so each says its total.
                  <span className="mb-1 hidden text-2xs whitespace-nowrap tabular-nums text-ink-700 @2xl:block">{format(total)}</span>
                )}
                {total > 0 && (
                  <span
                    className="flex w-full max-w-10 flex-col gap-0.5 overflow-hidden rounded-t-[4px]"
                    style={{ height: `max(${(total / max) * 100}%, 6px)` }}
                  >
                    {c.waiting > 0 && <span className="min-h-0.5 bg-ochre-500" style={{ flexGrow: c.waiting }} />}
                    {c.accepted > 0 && <span className="min-h-0.5 bg-brand-600" style={{ flexGrow: c.accepted }} />}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-2 hidden rounded-lg bg-ink-900 px-3 py-2 text-start whitespace-nowrap shadow-lg group-hover:block group-focus-visible:block",
                    // The end columns' tooltips open inwards, or a phone would cut them off.
                    i === 0 ? "left-0" : i === columns.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2"
                  )}
                >
                  <span className="block text-2xs text-white/75">{c.name}</span>
                  <span className="block text-sm font-semibold text-white">{format(total)}</span>
                  <span className="block text-2xs text-white/90">
                    {copy.accepted} {format(c.accepted)}
                  </span>
                  <span className="block text-2xs text-white/90">
                    {copy.waiting} {format(c.waiting)}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <div className="ms-14 mt-2 flex" aria-hidden="true">
        {columns.map((c) => (
          <span
            key={c.day}
            className={cn("flex-1 text-center text-2xs text-ink-600", c.selected && "font-semibold text-brand-800")}
          >
            {c.label}
          </span>
        ))}
      </div>

      <details className="mt-4 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-brand-700 hover:text-brand-800">
          {copy.table}
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full max-w-xl text-start">
            <thead className="text-xs text-ink-600">
              <tr>
                <th scope="col" className="py-1.5 text-start font-medium">
                  {copy.day}
                </th>
                {[copy.accepted, copy.waiting, copy.total].map((label) => (
                  <th key={label} scope="col" className="py-1.5 ps-4 text-end font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {columns.map((c) => (
                <tr key={c.day} className="border-t border-ink-100">
                  <th scope="row" className="py-1.5 text-start font-normal text-ink-700">
                    {c.name}
                  </th>
                  {[c.accepted, c.waiting, c.accepted + c.waiting].map((n, i) => (
                    <td key={i} className="py-1.5 ps-4 text-end tabular-nums text-ink-900">
                      {format(n)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
