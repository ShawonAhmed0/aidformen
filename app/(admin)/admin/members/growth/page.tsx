import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { ColumnChart, GrowthLine, type Point } from "@/components/admin/ReportCharts";
import { getMemberGrowth } from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import {
  buildGrowthSeries,
  growthMetrics,
  growthRanges,
  type GrowthMetric,
  type GrowthRange,
  type GrowthSeries,
} from "@/lib/members/growth";
import { cn } from "@/lib/utils";

const copy = {
  bn: {
    title: "সদস্য বৃদ্ধি",
    intro: "নিবন্ধন, নতুন সদস্যপদ ও গৃহীত চাঁদা — ঢাকার সময় অনুযায়ী দিন ও মাস।",
    ranges: { "7": "৭ দিন", "28": "২৮ দিন", "90": "৯০ দিন", "365": "১ বছর", all: "শুরু থেকে" },
    metrics: { registrations: "নিবন্ধন", new_paid: "নতুন সদস্যপদ", dues: "গৃহীত চাঁদা" },
    metricHelp: {
      registrations: "অ্যাকাউন্ট খুলে প্রোফাইল পূরণ করেছেন",
      new_paid: "প্রথমবার সাধারণ বা আজীবন সদস্যপদ পেয়েছেন",
      dues: "যাচাই করে গৃহীত পেমেন্ট, গ্রহণের দিন অনুযায়ী",
    },
    perDay: "প্রতিদিন",
    perMonth: "প্রতি মাসে",
    runningTotal: "মোট (সময়ের সাথে)",
    vsPrevious: "আগের একই সময়ের তুলনায়",
    noPrevious: "আগের সময়ের তথ্য নেই",
    fromZero: "আগের একই সময়ে ছিল শূন্য",
    table: "সারণি দেখুন",
    unit: { registrations: "জন", new_paid: "জন", dues: "" },
    failed: "তথ্য পড়া যায়নি।",
  },
  en: {
    title: "Growth",
    intro: "Registrations, new memberships and dues accepted — by Dhaka day and month.",
    ranges: { "7": "7 days", "28": "28 days", "90": "90 days", "365": "1 year", all: "Lifetime" },
    metrics: { registrations: "Registrations", new_paid: "New memberships", dues: "Dues accepted" },
    metricHelp: {
      registrations: "Opened an account and completed the profile",
      new_paid: "Got a general or lifetime membership for the first time",
      dues: "Payments verified and accepted, by the day accepted",
    },
    perDay: "Per day",
    perMonth: "Per month",
    runningTotal: "Running total",
    vsPrevious: "vs the period before",
    noPrevious: "No earlier period",
    fromZero: "Up from zero in the period before",
    table: "Show as table",
    unit: { registrations: "", new_paid: "", dues: "" },
    failed: "Could not read the figures.",
  },
};

function change(series: GrowthSeries) {
  if (series.previous === null) return null;
  if (series.previous === 0) return series.total === 0 ? 0 : null;
  return Math.round(((series.total - series.previous) / series.previous) * 100);
}

export default async function MemberGrowthPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; metric?: string }>;
}) {
  const [params, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const t = copy[locale];
  const range: GrowthRange = (growthRanges as readonly string[]).includes(params.range ?? "")
    ? (params.range as GrowthRange)
    : "28";
  const metric: GrowthMetric = (growthMetrics as readonly string[]).includes(params.metric ?? "")
    ? (params.metric as GrowthMetric)
    : "registrations";
  const result = await getMemberGrowth();

  const numberFmt = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-IN");
  const formatFor = (m: GrowthMetric) => (n: number) => (m === "dues" ? `৳${numberFmt.format(n)}` : numberFmt.format(n));
  const href = (next: { range?: GrowthRange; metric?: GrowthMetric }) => {
    const query = new URLSearchParams({ range: next.range ?? range, metric: next.metric ?? metric });
    return `/admin/members/growth?${query}`;
  };

  const header = (
    <div>
      <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
      <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
    </div>
  );

  if (!result.ok) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {header}
        <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.failed}</p>
      </div>
    );
  }

  const all = Object.fromEntries(
    growthMetrics.map((m) => [m, buildGrowthSeries(result.rows, m, range)])
  ) as Record<GrowthMetric, GrowthSeries>;
  const series = all[metric];
  const format = formatFor(metric);
  const unit = () => t.unit[metric];

  const dateFmt = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const longDayFmt = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const monthFmt = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { month: "short", timeZone: "UTC" });
  const longMonthFmt = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  // Label a handful of positions only; every label on 90 columns would collide.
  const every = Math.max(1, Math.ceil(series.buckets.length / 7));
  const asDate = (start: string) => new Date(`${start}T00:00:00Z`);
  const periodPoints: Point[] = series.buckets.map((bucket, i) => {
    const shown = i % every === 0 || i === series.buckets.length - 1;
    const date = asDate(bucket.start);
    const label = series.granularity === "day" ? dateFmt.format(date) : monthFmt.format(date);
    return {
      label: shown ? label : "",
      narrow: shown && (i % (every * 2) === 0 || i === series.buckets.length - 1) ? label : "",
      name: series.granularity === "day" ? longDayFmt.format(date) : longMonthFmt.format(date),
      value: bucket.value,
    };
  });
  const runningPoints: Point[] = periodPoints.map((point, i) => ({
    ...point,
    value: series.before + series.buckets.slice(0, i + 1).reduce((sum, b) => sum + b.value, 0),
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {header}

      <nav className="flex flex-wrap gap-2" aria-label={t.title}>
        {growthRanges.map((r) => (
          <Link
            key={r}
            href={href({ range: r })}
            aria-current={r === range ? "page" : undefined}
            className={cn(
              "inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-ui",
              r === range ? "bg-brand-800 text-white" : "bg-surface-sunken text-ink-700 hover:bg-brand-50 hover:text-brand-800"
            )}
          >
            {t.ranges[r]}
          </Link>
        ))}
      </nav>

      <div className="overflow-hidden rounded-2xl border border-ink-200 bg-surface">
        <div className="grid border-b border-ink-200 sm:grid-cols-3">
          {growthMetrics.map((m) => {
            const s = all[m];
            const pct = change(s);
            const selected = m === metric;
            return (
              <Link
                key={m}
                href={href({ metric: m })}
                aria-current={selected ? "true" : undefined}
                className={cn(
                  "relative block border-ink-200 p-5 transition-ui not-last:border-b sm:border-s sm:not-last:border-b-0 sm:first:border-s-0",
                  selected ? "bg-brand-50" : "hover:bg-surface-sunken"
                )}
              >
                {selected && <span className="absolute inset-x-0 top-0 h-1 bg-brand-700" aria-hidden="true" />}
                <span className="block text-sm font-medium text-ink-700">{t.metrics[m]}</span>
                <span className="mt-1 block font-display text-3xl tabular-nums text-ink-900">
                  {formatFor(m)(s.total)}
                </span>
                <span className="mt-1 flex items-center gap-1 text-xs text-ink-600">
                  {pct === null ? (
                    s.previous === null ? (
                      t.noPrevious
                    ) : (
                      <>
                        <ArrowUpRight className="size-3.5 text-success" aria-hidden="true" />
                        {t.fromZero}
                      </>
                    )
                  ) : (
                    <>
                      {pct > 0 ? (
                        <ArrowUpRight className="size-3.5 text-success" aria-hidden="true" />
                      ) : pct < 0 ? (
                        <ArrowDownRight className="size-3.5 text-danger" aria-hidden="true" />
                      ) : (
                        <Minus className="size-3.5 text-ink-400" aria-hidden="true" />
                      )}
                      <span className="font-semibold tabular-nums text-ink-800">
                        {pct > 0 ? "+" : ""}
                        {numberFmt.format(pct)}%
                      </span>
                      {t.vsPrevious}
                    </>
                  )}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="space-y-8 p-5 sm:p-6">
          <section aria-labelledby="growth-period">
            <h2 id="growth-period" className="mb-1 text-base font-semibold text-ink-900">
              {t.metrics[metric]} · {series.granularity === "day" ? t.perDay : t.perMonth}
            </h2>
            <p className="mb-4 text-xs text-ink-500">{t.metricHelp[metric]}</p>
            <ColumnChart points={periodPoints} format={format} unit={unit} tableLabel={t.table} />
          </section>
          <section aria-labelledby="growth-total">
            <h2 id="growth-total" className="mb-4 text-base font-semibold text-ink-900">
              {t.metrics[metric]} · {t.runningTotal}
            </h2>
            <GrowthLine
              points={runningPoints}
              format={format}
              unit={unit}
              tableLabel={t.table}
              dots={series.buckets.length <= 31}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
