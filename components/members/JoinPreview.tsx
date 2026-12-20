"use client";

import { CheckCircle2, Circle, Clock, Info, Receipt, UserRound } from "lucide-react";

import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import { paymentMethodLabels, paymentMethods, type MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

const dhakaYear = () => new Intl.DateTimeFormat("en", { timeZone: "Asia/Dhaka", year: "numeric" }).format(new Date());

/**
 * The slip beside the form: what the registration will look like, read from
 * the form as it is filled in. Only things that are true before an
 * administrator has looked at it: the member ID stays masked and nothing
 * says "verified", since both come with the approval.
 */
export function JoinPreview({
  locale,
  plan,
  planDetail,
  payNow,
  name,
  profession,
  district,
  photo,
  hasDoc,
  receipt,
  trx,
  method,
  amount,
}: {
  locale: "bn" | "en";
  plan: MemberPlan;
  /** "1 year", "3 months": how long the fee covers. */
  planDetail: string | null;
  payNow: boolean;
  name: string;
  profession: string | null;
  district: string | null;
  photo: string | null;
  hasDoc: boolean;
  receipt: { preview: string | null } | null;
  trx: string;
  method: string;
  amount: number | null;
}) {
  const t = membershipCopy[locale];
  const layout = t.joinLayout;
  const paid = plan !== "free";
  const notice = !paid ? layout.statusFree : payNow ? layout.statusPending : layout.statusPayLater;
  const methodLabel = (paymentMethods as readonly string[]).includes(method)
    ? paymentMethodLabels[method as (typeof paymentMethods)[number]][locale]
    : null;

  const row = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className="min-w-0 font-medium break-words text-ink-900">{value}</dd>
    </div>
  );
  const ticked = (done: boolean, missing: string) => (
    <span className="inline-flex items-center gap-1.5">
      {done ? (
        <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <Circle className="size-4 shrink-0 text-ink-300" aria-hidden="true" />
      )}
      <span className={done ? undefined : "font-normal text-ink-500"}>{done ? layout.done : missing}</span>
    </span>
  );

  return (
    <aside aria-labelledby="join-preview" className="space-y-5 xl:sticky xl:top-6 xl:-mx-1 xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto xl:px-1">
      <div>
        <h2 id="join-preview" className="font-sans text-lg font-semibold text-brand-900">
          {paid && payNow ? layout.previewTitle : layout.previewTitleFree}
        </h2>
        <p className="text-xs text-ink-500">{layout.previewHint}</p>
      </div>

      <p
        className={cn(
          "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm font-medium",
          paid
            ? "border-warning-line bg-warning-soft text-warning-strong"
            : "border-success-line bg-success-soft text-success-strong"
        )}
      >
        {paid ? (
          <Clock className="mt-1 size-4 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mt-1 size-4 shrink-0" aria-hidden="true" />
        )}
        {notice}
      </p>

      <div className="flex items-center gap-4">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-full bg-surface-sunken ring-2 ring-brand-200">
          {photo ? (
            // A local object URL of the picked file: next/image can't load it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="size-full object-cover" />
          ) : (
            <UserRound className="absolute inset-0 m-auto size-9 text-ink-300" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <p className={cn("text-lg leading-snug font-semibold break-words", name ? "text-ink-900" : "text-ink-400")}>
            {name || layout.previewName}
          </p>
          <p className="text-sm text-ink-600">{[profession, district].filter(Boolean).join(" · ") || t.card.org}</p>
          <span className="mt-1.5 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
            {t.plans[plan].name}
            {planDetail ? ` (${planDetail})` : ""}
          </span>
        </div>
      </div>

      <dl className="space-y-2.5 border-t border-ink-200 pt-4 text-sm">
        {row(
          t.account.memberId,
          paid ? (
            <>
              <span className="font-mono">AFM-{dhakaYear()}-•••••</span>
              <span className="block text-xs font-normal text-ink-500">{t.account.noMemberId}</span>
            </>
          ) : (
            <span className="font-normal text-ink-600">{layout.memberIdFree}</span>
          )
        )}
        {row(
          layout.status,
          <span className="inline-flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
            {layout.statusDraft}
          </span>
        )}
        {row(layout.photo, ticked(Boolean(photo), layout.missing))}
        {row(layout.proof, ticked(hasDoc, layout.skipped))}
      </dl>

      {payNow && paid && (
        <section aria-labelledby="join-voucher" className="rounded-lg border border-ink-300 bg-surface-sunken p-4">
          <h3 id="join-voucher" className="flex items-center gap-2 font-sans text-base font-semibold text-ink-900">
            <Receipt className="size-4 text-brand-700" aria-hidden="true" />
            {layout.voucher}
          </h3>
          <div className="mt-3 flex items-start gap-3">
            <dl className="min-w-0 flex-1 space-y-1.5 text-sm">
              {(
                [
                  [layout.amount, amount ? formatTaka(amount, locale) : "—"],
                  [layout.method, methodLabel ?? "—"],
                  ["TrxID", <span key="trx" className="font-mono uppercase">{trx || "—"}</span>],
                  [layout.receiptShort, ticked(Boolean(receipt), layout.skipped)],
                ] as [string, React.ReactNode][]
              ).map(([label, value]) => (
                <div key={label} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
                  <dt className="text-ink-500">{label}</dt>
                  <dd className="min-w-0 font-medium break-all text-ink-900">{value}</dd>
                </div>
              ))}
            </dl>
            {receipt?.preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={receipt.preview}
                alt=""
                className="h-24 w-16 shrink-0 rounded-sm border border-ink-200 bg-surface object-cover object-top"
              />
            )}
          </div>
        </section>
      )}

      {paid && (
        <p className="flex items-start gap-2.5 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm text-brand-900">
          <Info className="mt-1 size-4 shrink-0 text-brand-700" aria-hidden="true" />
          {layout.approvalNote}
        </p>
      )}
    </aside>
  );
}
