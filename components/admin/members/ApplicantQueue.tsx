"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileCheck2,
  FileX2,
  History,
  ReceiptText,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import type { QueueItem } from "@/lib/members/queue-items";
import { cn } from "@/lib/utils";
import { useAdminLocale } from "../AdminLocale";
import {
  ApprovalDialog,
  PlanPill,
  type ApprovalOutcome,
} from "./ApprovalDialog";

const copy = {
  bn: {
    title: "আবেদনের সারি",
    subtitle:
      "পেমেন্ট জমা দিয়ে অনুমোদনের অপেক্ষায় আছেন যাঁরা। সবচেয়ে পুরোনো আবেদন আগে।",
    tabs: { all: "সব অপেক্ষমাণ", general: "সাধারণ", lifetime: "আজীবন / দাতা" },
    tabsLabel: "আবেদনের ধরন",
    history: "গৃহীত ও ফেরত",
    colId: "সদস্য নম্বর",
    colApplicant: "আবেদনকারী",
    colDistrict: "জেলা",
    colWork: "পেশা ও ভূমিকা",
    colCategory: "ধরন",
    colCheck: "যাচাইয়ের জন্য",
    colActions: "কাজ",
    newId: "নতুন",
    renewal: "নবায়ন",
    idGiven: "পরিচয়ের প্রমাণ দেওয়া",
    idMissing: "পরিচয়ের প্রমাণ নেই",
    receiptGiven: "রসিদ দেওয়া",
    receiptMissing: "রসিদ নেই",
    waiting: (d: string) => `${d} দিন`,
    today: "আজ",
    approve: "অনুমোদন",
    reject: "ফেরত",
    review: (name: string) => `${name}-এর আবেদন খুলুন`,
    approveName: (name: string) => `${name}-এর আবেদন অনুমোদনের জন্য খুলুন`,
    rejectName: (name: string) => `${name}-এর আবেদন ফেরতের জন্য খুলুন`,
    empty: "যাচাইয়ের অপেক্ষায় কোনো আবেদন নেই।",
    emptyHint: "নতুন কেউ পেমেন্ট জমা দিলে এখানে দেখা যাবে।",
    emptyTab: "এই ধরনের কোনো আবেদন অপেক্ষায় নেই।",
    shown: (from: string, to: string, total: string) =>
      `${total}টির মধ্যে ${from}–${to}`,
    previous: "আগের পাতা",
    next: "পরের পাতা",
    page: (n: string) => `পাতা ${n}`,
    pages: "পাতা",
  },
  en: {
    title: "Applicant queue",
    subtitle:
      "Everyone who has sent a payment and is waiting for a decision. Oldest first.",
    tabs: {
      all: "All pending",
      general: "General",
      lifetime: "Lifetime / donor",
    },
    tabsLabel: "Kind of application",
    history: "Accepted & returned",
    colId: "Member ID",
    colApplicant: "Applicant",
    colDistrict: "District",
    colWork: "Profession & involvement",
    colCategory: "Category",
    colCheck: "To verify",
    colActions: "Actions",
    newId: "New",
    renewal: "Renewal",
    idGiven: "ID proof given",
    idMissing: "No ID proof",
    receiptGiven: "Receipt given",
    receiptMissing: "No receipt",
    waiting: (d: string) => `${d}d`,
    today: "Today",
    approve: "Approve",
    reject: "Return",
    review: (name: string) => `Open ${name}'s application`,
    approveName: (name: string) => `Open ${name}'s application to approve`,
    rejectName: (name: string) => `Open ${name}'s application to return`,
    empty: "No applications are waiting.",
    emptyHint: "A new payment shows up here as soon as it is sent.",
    emptyTab: "Nothing of this kind is waiting.",
    shown: (from: string, to: string, total: string) =>
      `${from}–${to} of ${total}`,
    previous: "Previous page",
    next: "Next page",
    page: (n: string) => `Page ${n}`,
    pages: "Pages",
  },
};

const PAGE_SIZE = 8;
/** Asks the queue on this page to open one application. */
const OPEN_EVENT = "afm:review-payment";
const EASE = [0.2, 0, 0, 1] as const;
type Tab = "all" | "general" | "lifetime";

const approveClass =
  "inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-xs transition-ui hover:bg-brand-700 active:bg-brand-900";
const rejectClass =
  "inline-flex h-10 items-center gap-1.5 rounded-lg border border-danger-line bg-surface px-3 text-sm font-semibold text-danger transition-ui hover:border-danger hover:bg-danger-soft";

/**
 * The waiting applications as a table, each opening the approval dialog.
 * "Approve" and "Return" on a row open that dialog rather than deciding on the
 * spot: an approval hands out the next member number, so it is confirmed with
 * the proof and the card in view.
 *
 * `#payment-<id>` in the address opens that application on load; the member
 * list on the same page asks through ReviewPaymentButton.
 */
export function ApplicantQueue({
  items,
  historyLink = true,
  className,
}: {
  items: QueueItem[];
  /** The link to accepted and returned payments; off where the page already has those tabs. */
  historyLink?: boolean;
  className?: string;
}) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const router = useRouter();
  const number = (n: number) =>
    n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");

  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<{
    id: string;
    intent: "approve" | "reject";
  } | null>(null);
  const [flash, setFlash] = useState<ApprovalOutcome | null>(null);
  // Decided here but not yet gone from the server's list: hidden at once.
  const [handled, setHandled] = useState<ReadonlySet<string>>(new Set());

  const waiting = useMemo(
    () => items.filter((item) => !handled.has(item.id)),
    [items, handled],
  );
  const counts: Record<Tab, number> = {
    all: waiting.length,
    general: waiting.filter((item) => item.plan === "general").length,
    lifetime: waiting.filter((item) => item.plan === "lifetime").length,
  };
  const rows =
    tab === "all" ? waiting : waiting.filter((item) => item.plan === tab);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(
    current * PAGE_SIZE,
    current * PAGE_SIZE + PAGE_SIZE,
  );

  // The dialog steps through the tab's rows, whichever page they are on.
  const openIndex = open ? rows.findIndex((item) => item.id === open.id) : -1;
  const openItem = openIndex >= 0 ? rows[openIndex] : null;
  const step = (to: number) => () => {
    setFlash(null);
    setOpen({ id: rows[to].id, intent: "approve" });
  };

  // Read through a ref: the listener is set up once, the list changes with every refresh.
  const known = useRef(items);
  useEffect(() => {
    known.current = items;
  }, [items]);

  useEffect(() => {
    const show = (id: string) => {
      if (!known.current.some((item) => item.id === id)) return;
      setTab("all");
      setFlash(null);
      setOpen({ id, intent: "approve" });
    };
    // From a row of the member list on this page (ReviewPaymentButton).
    const onRequest = (event: Event) =>
      show((event as CustomEvent<string>).detail);
    window.addEventListener(OPEN_EVENT, onRequest);

    // From a link on another page: /admin/members/payments#payment-<id>.
    const id = /^#payment-([0-9a-f-]{36})$/i.exec(window.location.hash)?.[1];
    let tidy: ReturnType<typeof setTimeout> | undefined;
    if (id) {
      show(id);
      // Taken off the address, or a reload would reopen an application already
      // decided. A tick later: the router takes over history.replaceState in
      // an effect of its own, which runs after this one, and would otherwise
      // put the old address back on its next refresh.
      tidy = setTimeout(() => {
        history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }, 0);
    }
    return () => {
      window.removeEventListener(OPEN_EVENT, onRequest);
      clearTimeout(tidy);
    };
  }, []);

  const close = () => {
    setOpen(null);
    setFlash(null);
  };

  const done = (outcome: ApprovalOutcome) => {
    const next = rows[openIndex + 1] ?? rows[openIndex - 1] ?? null;
    setHandled((before) => new Set(before).add(outcome.id));
    if (next) {
      setFlash(outcome);
      setOpen({ id: next.id, intent: "approve" });
    } else {
      close();
      // Only once the dialog is shut: a toast would sit under its backdrop.
      const { card } = outcome;
      toast.success(outcome.message, card ? {
        // Long enough to reach the button: the row it came from is gone.
        duration: 12_000,
        action: { label: card.label, onClick: () => router.push(card.href) },
      } : undefined);
    }
    router.refresh();
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="queue"
        aria-labelledby="queue-title"
        className={cn(
          "@container scroll-mt-24 overflow-hidden rounded-2xl border border-ink-200 bg-surface shadow-xs",
          className,
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 pt-5">
          <div className="min-w-0">
            <h2
              id="queue-title"
              className="flex items-center gap-2.5 text-xl text-ink-900"
            >
              {t.title}
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-sans text-xs font-semibold tabular-nums",
                  counts.all
                    ? "bg-warning-soft text-warning ring-1 ring-warning-line"
                    : "bg-success-soft text-success",
                )}
              >
                {number(counts.all)}
              </span>
            </h2>
            <p className="mt-1 text-sm text-ink-600">{t.subtitle}</p>
          </div>
          {historyLink && (
            <Link
              href="/admin/members/payments?status=approved"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-ink-200 px-3.5 text-sm font-medium text-ink-700 transition-ui hover:border-brand-300 hover:text-brand-800"
            >
              <History className="size-4" aria-hidden="true" />
              {t.history}
            </Link>
          )}
        </div>

        <div
          role="group"
          aria-label={t.tabsLabel}
          className="mt-4 flex flex-wrap gap-1 border-b border-ink-200 px-3"
        >
          {(Object.keys(t.tabs) as Tab[]).map((id) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setTab(id);
                  setPage(0);
                }}
                className={cn(
                  "relative inline-flex h-11 items-center gap-2 px-3 text-sm whitespace-nowrap transition-ui",
                  selected
                    ? "font-semibold text-brand-800"
                    : "text-ink-600 hover:text-ink-900",
                )}
              >
                {t.tabs[id]}
                <span
                  className={cn(
                    "rounded-full px-2 text-xs tabular-nums",
                    selected
                      ? "bg-brand-100 text-brand-800"
                      : "bg-surface-sunken text-ink-600",
                  )}
                >
                  {number(counts[id])}
                </span>
                {selected && (
                  <motion.span
                    layoutId="queue-tab"
                    className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-700"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-success-soft text-success">
              <CircleCheck className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium text-ink-900">
              {counts.all ? t.emptyTab : t.empty}
            </p>
            {!counts.all && (
              <p className="mt-1 text-sm text-ink-600">{t.emptyHint}</p>
            )}
          </div>
        ) : (
          <>
            {/* Sized to the room this section has, not the window: the sidebar opens and folds. */}
            <table className="hidden w-full text-sm @4xl:table">
              <thead className="bg-surface-sunken text-xs text-ink-600">
                <tr>
                  <th
                    scope="col"
                    className="py-2.5 ps-5 pe-3 text-start font-medium"
                  >
                    {t.colId}
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-start font-medium"
                  >
                    {t.colApplicant}
                  </th>
                  <th
                    scope="col"
                    className="hidden px-3 py-2.5 text-start font-medium @6xl:table-cell"
                  >
                    {t.colDistrict}
                  </th>
                  <th
                    scope="col"
                    className="hidden px-3 py-2.5 text-start font-medium @5xl:table-cell"
                  >
                    {t.colWork}
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-start font-medium"
                  >
                    {t.colCategory}
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-start font-medium"
                  >
                    {t.colCheck}
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 ps-3 pe-5 text-end font-medium"
                  >
                    {t.colActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {visible.map((item, i) => (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.035, ease: EASE }}
                    className="align-middle transition-ui hover:bg-brand-50/50"
                  >
                    <td className="py-3 ps-5 pe-3">
                      {item.memberCode ? (
                        <span className="block font-mono text-xs whitespace-nowrap text-ink-800">
                          {item.memberCode}
                        </span>
                      ) : (
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-2xs font-semibold text-brand-800">
                          {t.newId}
                        </span>
                      )}
                      {item.memberCode && (
                        <span className="text-2xs text-ink-500">
                          {t.renewal}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFlash(null);
                          setOpen({ id: item.id, intent: "approve" });
                        }}
                        aria-label={t.review(item.name)}
                        className="group flex min-h-11 items-center gap-3 text-start"
                      >
                        <Avatar url={item.photoUrl} />
                        <span className="min-w-0">
                          <span className="block font-medium text-ink-900 group-hover:text-brand-700 group-hover:underline">
                            {item.name}
                          </span>
                          <span className="block text-xs text-ink-500">
                            {item.submitted}
                            <span className="@6xl:hidden">
                              {item.district && ` · ${item.district}`}
                            </span>
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="hidden px-3 py-3 text-ink-700 @6xl:table-cell">
                      {item.district ?? "—"}
                    </td>
                    <td className="hidden px-3 py-3 @5xl:table-cell">
                      <span className="block text-ink-800">
                        {item.profession ?? "—"}
                      </span>
                      {item.roles.length > 0 && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {item.roles.slice(0, 2).map((role) => (
                            <span
                              key={role}
                              className="rounded-full bg-ink-100 px-2 py-0.5 text-2xs font-semibold text-ink-700"
                            >
                              {role}
                            </span>
                          ))}
                          {item.roles.length > 2 && (
                            <span
                              title={item.roles.slice(2).join(", ")}
                              className="text-xs text-ink-500"
                            >
                              +{number(item.roles.length - 2)}
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <PlanPill plan={item.plan} label={item.planLabel} />
                    </td>
                    <td className="px-3 py-3">
                      <Proofs item={item} t={t} />
                    </td>
                    <td className="py-3 ps-3 pe-5">
                      <span className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFlash(null);
                            setOpen({ id: item.id, intent: "approve" });
                          }}
                          aria-label={t.approveName(item.name)}
                          className={approveClass}
                        >
                          <Check className="size-4" aria-hidden="true" />
                          {t.approve}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlash(null);
                            setOpen({ id: item.id, intent: "reject" });
                          }}
                          aria-label={t.rejectName(item.name)}
                          className={rejectClass}
                        >
                          <X className="size-4" aria-hidden="true" />
                          {t.reject}
                        </button>
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-ink-100 @4xl:hidden">
              {visible.map((item, i) => (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.035, ease: EASE }}
                  className="px-5 py-4"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFlash(null);
                      setOpen({ id: item.id, intent: "approve" });
                    }}
                    aria-label={t.review(item.name)}
                    className="flex w-full items-start gap-3 text-start"
                  >
                    <Avatar url={item.photoUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-ink-900">
                        {item.name}
                      </span>
                      <span className="block text-xs text-ink-500">
                        {[
                          item.memberCode ?? t.newId,
                          item.district,
                          item.profession,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <PlanPill
                        plan={item.plan}
                        label={item.planLabel}
                        className="mt-2"
                      />
                    </span>
                  </button>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <Proofs item={item} t={t} />
                    <span className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFlash(null);
                          setOpen({ id: item.id, intent: "approve" });
                        }}
                        aria-label={t.approveName(item.name)}
                        className={cn(approveClass, "h-11")}
                      >
                        <Check className="size-4" aria-hidden="true" />
                        {t.approve}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFlash(null);
                          setOpen({ id: item.id, intent: "reject" });
                        }}
                        aria-label={t.rejectName(item.name)}
                        className={cn(rejectClass, "h-11")}
                      >
                        <X className="size-4" aria-hidden="true" />
                        {t.reject}
                      </button>
                    </span>
                  </div>
                </motion.li>
              ))}
            </ul>

            {pages > 1 && (
              <nav
                aria-label={t.pages}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 px-5 py-3"
              >
                <p className="text-sm text-ink-600">
                  {t.shown(
                    number(current * PAGE_SIZE + 1),
                    number(current * PAGE_SIZE + visible.length),
                    number(rows.length),
                  )}
                </p>
                <div className="flex items-center gap-1">
                  <PageButton
                    label={t.previous}
                    disabled={current === 0}
                    onClick={() => setPage(current - 1)}
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </PageButton>
                  {Array.from({ length: pages }, (_, n) => (
                    <PageButton
                      key={n}
                      label={t.page(number(n + 1))}
                      selected={n === current}
                      onClick={() => setPage(n)}
                    >
                      {number(n + 1)}
                    </PageButton>
                  ))}
                  <PageButton
                    label={t.next}
                    disabled={current === pages - 1}
                    onClick={() => setPage(current + 1)}
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </PageButton>
                </div>
              </nav>
            )}
          </>
        )}
      </section>

      <ApprovalDialog
        item={openItem}
        index={Math.max(openIndex, 0)}
        total={rows.length}
        intent={open?.intent ?? "approve"}
        flash={flash}
        onClose={close}
        onPrevious={openIndex > 0 ? step(openIndex - 1) : null}
        onNext={
          openIndex >= 0 && openIndex < rows.length - 1
            ? step(openIndex + 1)
            : null
        }
        onDone={done}
      />
    </MotionConfig>
  );
}

function Avatar({ url }: { url: string | null }) {
  return (
    <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-surface-sunken ring-1 ring-ink-200">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          className="size-full object-cover"
          loading="lazy"
        />
      ) : (
        <UserRound
          className="absolute inset-0 m-auto size-5 text-ink-300"
          aria-hidden="true"
        />
      )}
    </span>
  );
}

/** What there is to check: the proof of identity, the receipt, the amount. Never "verified": nothing here has been checked yet. */
function Proofs({ item, t }: { item: QueueItem; t: (typeof copy)["bn"] }) {
  const IdIcon = item.hasIdProof ? FileCheck2 : FileX2;
  return (
    <span className="flex flex-col items-start gap-1">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-semibold whitespace-nowrap",
          item.hasIdProof
            ? "bg-success-soft text-success"
            : "bg-warning-soft text-warning",
        )}
      >
        <IdIcon className="size-3.5" aria-hidden="true" />
        {item.hasIdProof ? t.idGiven : t.idMissing}
      </span>
      <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-ink-700">
        <ReceiptText
          className={cn(
            "size-3.5",
            item.hasReceipt ? "text-ink-500" : "text-warning",
          )}
          aria-hidden="true"
        />
        <span className="font-semibold tabular-nums text-ink-900">
          {item.amount}
        </span>
        <span className="text-ink-500">
          · {item.hasReceipt ? t.receiptGiven : t.receiptMissing}
        </span>
      </span>
    </span>
  );
}

function PageButton({
  label,
  selected,
  disabled,
  onClick,
  children,
}: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={selected ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-11 place-items-center rounded-lg text-sm tabular-nums transition-ui disabled:pointer-events-none disabled:opacity-40",
        selected
          ? "bg-brand-800 font-semibold text-white"
          : "text-ink-700 hover:bg-brand-50 hover:text-brand-800",
      )}
    >
      {children}
    </button>
  );
}

/**
 * "Review payment" on a row of the member list: opens that member's
 * application in the queue's dialog, without leaving the page.
 */
export function ReviewPaymentButton({
  paymentId,
  className,
  children,
}: {
  paymentId: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: paymentId }))
      }
    >
      {children}
    </button>
  );
}
