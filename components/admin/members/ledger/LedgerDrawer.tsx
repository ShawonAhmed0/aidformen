"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileDown, Loader2, RotateCw, UserRound, X } from "lucide-react";

import { useAdminLocale } from "@/components/admin/AdminLocale";
import { CardThemeProbe, readTheme, saveBlob } from "@/components/members/IdCardView";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatDhakaDate, formatTaka } from "@/lib/i18n/membership";
import { drawReceipt, receiptPdf } from "@/lib/members/receipt";
import { receiptData, receiptNumber } from "@/lib/members/receipt-data";
import { archiveShortPath } from "@/lib/types/archive";
import {
  districtLabel,
  memberStanding,
  paymentMethodLabels,
  planLabels,
  professionLabel,
  standingLabels,
} from "@/lib/types/members";
import type { MemberLedger } from "@/lib/types/outreach";
import { cn } from "@/lib/utils";
import { ContactPanel } from "./ContactPanel";
import { ChangeHistory, ContactHistory } from "./histories";

const copy = {
  bn: {
    title: "সদস্যের হিসাব",
    close: "বন্ধ করুন",
    loading: "হিসাব খোলা হচ্ছে…",
    failed: "হিসাবটি পড়া যায়নি।",
    missing: "এই সদস্য আর নেই।",
    retry: "আবার চেষ্টা করুন",
    full: "পুরো প্রোফাইল",
    noId: "সদস্য নম্বর নেই",
    registered: (d: string) => `নিবন্ধন ${d}`,
    paid: "মোট পরিশোধ",
    paidHint: "ওয়েবসাইটে গৃহীত পেমেন্ট",
    waiting: "যাচাই বাকি",
    waitingNone: "কিছু বাকি নেই",
    count: (n: string) => `${n}টি পেমেন্ট`,
    validity: "মেয়াদ",
    lifetime: "আজীবন",
    none: "ফি নেই",
    noneHint: "প্রাথমিক সদস্যপদ বিনামূল্যে",
    until: (left: string) => `আর ${left}`,
    since: (ago: string) => `শেষ হয়েছে ${ago} আগে`,
    days: (n: string) => `${n} দিন`,
    months: (n: string) => `${n} মাস`,
    renewal: (month: string, year: string) => `এখন নবায়ন করতে লাগবে মাসে ${month} বা বছরে ${year}। বন্ধ থাকা মাসের জন্য বকেয়া ধরা হয় না।`,
    contact: "যোগাযোগ",
    payments: "পেমেন্ট",
    noPayments: "কোনো পেমেন্ট নেই।",
    status: { pending: "যাচাই বাকি", approved: "গৃহীত", rejected: "ফেরত" },
    year: "১ বছর",
    admission: "ভর্তি ফি সহ",
    approvedBy: (name: string, d: string) => `${name} গ্রহণ করেছেন, ${d}`,
    rejectedBy: (name: string, d: string) => `${name} ফেরত দিয়েছেন, ${d}`,
    decided: (d: string) => `সিদ্ধান্ত ${d}`,
    receipt: "রসিদ",
    receiptFor: (n: string) => `রসিদ ${n} ডাউনলোড করুন`,
    receiptFailed: "রসিদটি তৈরি করা যায়নি।",
    review: "যাচাই করুন",
    log: "যোগাযোগের লগ",
    comments: "পোস্টে মন্তব্য",
    noComments: "কোনো মন্তব্য নেই।",
    commentsFailed: "মন্তব্যগুলো পড়া যায়নি।",
    commentStatus: { pending: "অনুমোদন বাকি", approved: "প্রকাশিত", rejected: "ফেরত" },
    changes: "পরিবর্তনের লগ",
  },
  en: {
    title: "Member record",
    close: "Close",
    loading: "Opening the record…",
    failed: "The record could not be read.",
    missing: "This member no longer exists.",
    retry: "Try again",
    full: "Full profile",
    noId: "No member ID",
    registered: (d: string) => `Registered ${d}`,
    paid: "Total paid",
    paidHint: "Payments accepted on the site",
    waiting: "To check",
    waitingNone: "Nothing waiting",
    count: (n: string) => `${n} ${n === "1" ? "payment" : "payments"}`,
    validity: "Valid until",
    lifetime: "Lifetime",
    none: "No dues",
    noneHint: "Primary membership is free",
    until: (left: string) => `${left} left`,
    since: (ago: string) => `Ended ${ago} ago`,
    days: (n: string) => `${n} ${n === "1" ? "day" : "days"}`,
    months: (n: string) => `${n} months`,
    renewal: (month: string, year: string) =>
      `Renewing now costs ${month} a month or ${year} a year. Nothing is owed for the months it was off.`,
    contact: "Contact",
    payments: "Payments",
    noPayments: "No payments.",
    status: { pending: "To check", approved: "Accepted", rejected: "Returned" },
    year: "1 year",
    admission: "with admission fee",
    approvedBy: (name: string, d: string) => `Accepted by ${name}, ${d}`,
    rejectedBy: (name: string, d: string) => `Returned by ${name}, ${d}`,
    decided: (d: string) => `Decided ${d}`,
    receipt: "Receipt",
    receiptFor: (n: string) => `Download receipt ${n}`,
    receiptFailed: "The receipt could not be made.",
    review: "Check it",
    log: "Contact log",
    comments: "Comments on posts",
    noComments: "No comments.",
    commentsFailed: "The comments could not be read.",
    commentStatus: { pending: "To approve", approved: "Published", rejected: "Returned" },
    changes: "Change log",
  },
};

const statusTone = { pending: "warning", approved: "success", rejected: "danger" } as const;
const standingTone = { active: "success", lifetime: "brand", expired: "warning", free: "neutral" } as const;

function Tile({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: "success" | "warning" }) {
  return (
    <div
      className={cn(
        "rounded-xl border p-3.5",
        tone === "success"
          ? "border-success-line bg-success-soft"
          : tone === "warning"
            ? "border-warning-line bg-warning-soft"
            : "border-ink-200 bg-surface-sunken/60"
      )}
    >
      <dt className="text-xs font-medium text-ink-700">{label}</dt>
      <dd>
        <span className="mt-0.5 block font-display text-xl leading-snug tabular-nums text-ink-900">{value}</span>
        <span className="mt-0.5 block text-xs text-ink-600">{hint}</span>
      </dd>
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-ink-200 px-5 py-5 sm:px-6">
      <h3 className="mb-3 flex items-baseline justify-between gap-3 font-sans text-base font-semibold text-ink-900">
        {title}
        {aside && <span className="text-xs font-normal text-ink-600">{aside}</span>}
      </h3>
      {children}
    </section>
  );
}

/** One member's money and history beside the list it was opened from. */
export function LedgerDrawer({ memberId, onClose }: { memberId: string; onClose: () => void }) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const [ledger, setLedger] = useState<MemberLedger | null>(null);
  const [problem, setProblem] = useState<"failed" | "missing" | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(`/admin/members/${memberId}/ledger`, { signal, cache: "no-store" });
        if (response.status === 404) return setProblem("missing");
        // A session that ran out answers with the login page, not JSON.
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
          return setProblem("failed");
        }
        const next = (await response.json()) as MemberLedger;
        if (signal?.aborted) return;
        setLedger(next);
        setProblem(null);
      } catch (error) {
        if (!signal?.aborted) {
          console.error("[ledger]", error);
          setProblem("failed");
        }
      }
    },
    [memberId]
  );

  useEffect(() => {
    const stop = new AbortController();
    if (!dialog.current?.open) dialog.current?.showModal();
    // Its setState calls all come after the request has answered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(stop.signal);
    return () => stop.abort();
  }, [load]);

  const name = ledger && ((locale === "en" && ledger.member.full_name_en) || ledger.member.full_name);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      aria-labelledby="ledger-title"
      className="my-0 me-0 ms-auto h-dvh max-h-none w-full max-w-xl overflow-hidden bg-surface p-0 text-foreground shadow-2xl transition-[translate] duration-200 ease-out backdrop:bg-brand-950/50 open:flex open:flex-col motion-safe:starting:open:translate-x-full"
    >
      <header className="flex items-center gap-3 border-b border-ink-200 px-5 py-3 sm:px-6">
        <h2 id="ledger-title" className="min-w-0 flex-1 truncate font-sans text-base font-semibold text-ink-900">
          {t.title}
        </h2>
        {ledger && (
          <Link
            href={`/admin/members/${memberId}`}
            onClick={() => dialog.current?.close()}
            className={cn(buttonVariants({ variant: "ghost" }), "px-2")}
          >
            {t.full}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
        <Button type="button" variant="ghost" size="icon" aria-label={t.close} onClick={() => dialog.current?.close()}>
          <X aria-hidden="true" />
        </Button>
      </header>

      {ledger ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <LedgerBody ledger={ledger} name={name ?? ""} locale={locale} reload={() => void load()} close={() => dialog.current?.close()} />
        </div>
      ) : problem ? (
        <div role="alert" className="grid flex-1 place-content-center justify-items-center gap-4 p-6 text-center">
          <p className="text-sm text-danger">{t[problem]}</p>
          {problem === "failed" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setProblem(null);
                void load();
              }}
            >
              <RotateCw aria-hidden="true" />
              {t.retry}
            </Button>
          )}
        </div>
      ) : (
        <p role="status" className="flex flex-1 items-center justify-center gap-2 text-sm text-ink-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {t.loading}
        </p>
      )}
    </dialog>
  );
}

function LedgerBody({
  ledger,
  name,
  locale,
  reload,
  close,
}: {
  ledger: MemberLedger;
  name: string;
  locale: AdminLocale;
  reload: () => void;
  close: () => void;
}) {
  const t = copy[locale];
  const { member, payments, fees } = ledger;
  const probe = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState<string | null>(null);
  const [receiptFailed, setReceiptFailed] = useState(false);
  // Read once: what "today" is shouldn't move while the drawer is open.
  const [now] = useState(() => Date.now());

  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const taka = (n: number) => formatTaka(n, locale);
  const date = (iso: string) => formatDhakaDate(iso, locale);
  const standing = memberStanding(member, now);
  const total = (status: "approved" | "pending") => {
    const rows = payments.filter((p) => p.status === status);
    return { amount: rows.reduce((sum, p) => sum + p.amount, 0), count: rows.length };
  };
  const paid = total("approved");
  const waiting = total("pending");
  const span = (ms: number) => {
    const days = Math.max(1, Math.round(ms / 86_400_000));
    return days < 60 ? t.days(number(days)) : t.months(number(Math.floor(days / 30)));
  };
  const gap = member.expires_at ? new Date(member.expires_at).getTime() - now : 0;

  const download = async (id: string) => {
    const payment = payments.find((p) => p.id === id);
    if (!payment || !probe.current) return;
    setDrawing(id);
    setReceiptFailed(false);
    try {
      const canvas = await drawReceipt(receiptData(member, payment, locale), readTheme(probe.current));
      saveBlob(await receiptPdf(canvas), `aidformen-receipt-${receiptNumber(id)}.pdf`);
    } catch (error) {
      console.error("[ledger] receipt", error);
      setReceiptFailed(true);
    } finally {
      setDrawing(null);
    }
  };

  return (
    <>
      <CardThemeProbe probeRef={probe} />
      <div className="space-y-5 px-5 py-5 sm:px-6">
        <div className="flex items-start gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-ink-200 bg-surface-sunken">
            {member.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={member.photo_url} alt="" className="size-full object-cover" />
            ) : (
              <UserRound className="absolute inset-0 m-auto size-7 text-ink-400" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl leading-snug text-ink-900">{name}</p>
            <p className="text-sm tabular-nums text-ink-700">
              {member.member_code ?? t.noId} · {member.phone}
            </p>
            <p className="text-xs text-ink-600">
              {[
                districtLabel(member.district, locale),
                professionLabel(member.profession, locale, member.profession_other),
                t.registered(date(member.created_at)),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <Badge tone={standingTone[standing]} size="sm" className="mt-2">
              {planLabels[member.plan][locale]} · {standingLabels[standing][locale]}
            </Badge>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Tile label={t.paid} value={taka(paid.amount)} hint={paid.count ? t.count(number(paid.count)) : t.paidHint} tone={paid.count ? "success" : undefined} />
          <Tile
            label={t.waiting}
            value={taka(waiting.amount)}
            hint={waiting.count ? t.count(number(waiting.count)) : t.waitingNone}
            tone={waiting.count ? "warning" : undefined}
          />
          <div className="col-span-2 sm:col-span-1">
            {member.plan === "general" && member.expires_at ? (
              <Tile
                label={t.validity}
                value={date(member.expires_at)}
                hint={gap > 0 ? t.until(span(gap)) : t.since(span(-gap))}
                tone={gap > 0 ? undefined : "warning"}
              />
            ) : (
              <Tile
                label={t.validity}
                value={standing === "lifetime" ? t.lifetime : t.none}
                hint={standing === "lifetime" ? planLabels.lifetime[locale] : t.noneHint}
              />
            )}
          </div>
        </dl>
        {standing === "expired" && (
          <p className="text-sm text-ink-700">{t.renewal(taka(fees.monthly_fee), taka(fees.yearly_fee))}</p>
        )}
        <ContactPanel member={member} onChanged={reload} />
      </div>

      <Section title={t.payments} aside={t.paidHint}>
        {receiptFailed && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">
            {t.receiptFailed}
          </p>
        )}
        {payments.length === 0 ? (
          <p className="text-sm text-ink-600">{t.noPayments}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {payments.map((p) => (
              <li key={p.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold tabular-nums text-ink-900">{taka(p.amount)}</span>
                    <Badge tone={statusTone[p.status]} size="sm">
                      {t.status[p.status]}
                    </Badge>
                  </p>
                  <p className="text-sm text-ink-700">
                    {[
                      date(p.created_at),
                      planLabels[p.plan][locale],
                      p.months === null ? null : p.months === 12 ? t.year : t.months(number(p.months)),
                      p.admission ? t.admission : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-xs break-all text-ink-600">
                    {paymentMethodLabels[p.method][locale]} · <span className="font-mono">{p.trx_id}</span>
                  </p>
                  {p.reviewed_at && (
                    <p className="text-xs text-ink-600">
                      {p.staff
                        ? (p.status === "rejected" ? t.rejectedBy : t.approvedBy)(p.staff, date(p.reviewed_at))
                        : t.decided(date(p.reviewed_at))}
                    </p>
                  )}
                  {p.reject_reason && <p className="text-sm text-danger">{p.reject_reason}</p>}
                </div>
                {p.status === "pending" ? (
                  <Link
                    href={`/admin/members/payments#payment-${p.id}`}
                    onClick={close}
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    {t.review}
                  </Link>
                ) : (
                  p.status === "approved" && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={drawing !== null}
                      aria-label={t.receiptFor(receiptNumber(p.id))}
                      onClick={() => void download(p.id)}
                    >
                      {drawing === p.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <FileDown aria-hidden="true" />}
                      {t.receipt}
                    </Button>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t.log}>
        <ContactHistory contacts={ledger.contacts} locale={locale} />
      </Section>

      <Section title={t.comments}>
        {!ledger.comments ? (
          <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.commentsFailed}</p>
        ) : ledger.comments.length === 0 ? (
          <p className="text-sm text-ink-600">{t.noComments}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {ledger.comments.map((c) => (
              <li key={c.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                <p className="line-clamp-3 text-sm whitespace-pre-line text-ink-900">{c.body}</p>
                <p className="flex flex-wrap items-center gap-2 text-xs text-ink-600">
                  <Badge tone={statusTone[c.status]} size="sm">
                    {t.commentStatus[c.status]}
                  </Badge>
                  {date(c.created_at)}
                  {c.entry && (
                    <a
                      href={archiveShortPath(locale, c.entry.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-0 truncate text-brand-700 hover:underline"
                    >
                      {c.entry.heading}
                    </a>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t.changes}>
        <ChangeHistory changes={ledger.changes} locale={locale} />
      </Section>
    </>
  );
}
