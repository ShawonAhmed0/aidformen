"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CreditCard,
  ExternalLink,
  FileText,
  IdCard,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  ReceiptText,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

import { MemberCardPreview } from "@/components/members/MemberCardPreview";
import { Button } from "@/components/ui/button";
import {
  approveMemberPayment,
  rejectMemberPayment,
} from "@/lib/actions/members";
import type { QueueItem } from "@/lib/members/queue-items";
import { cn } from "@/lib/utils";
import { useAdminLocale } from "../AdminLocale";

const copy = {
  bn: {
    title: "সদস্য অনুমোদন ও পরিচয়পত্রের প্রিভিউ",
    position: (i: string, n: string) => `আবেদন ${i} / ${n}`,
    close: "বন্ধ করুন",
    previous: "আগের আবেদন",
    next: "পরের আবেদন",
    submitted: "জমা",
    waiting: (d: string) => `${d} দিন ধরে অপেক্ষায়`,
    today: "আজ জমা পড়েছে",
    applicant: "আবেদনকারীর তথ্য",
    district: "জেলা",
    profession: "পেশা",
    phone: "ফোন",
    email: "ইমেইল",
    blood: "রক্তের গ্রুপ",
    registered: "নিবন্ধন",
    memberId: "সদস্য নম্বর",
    noMemberId: "অনুমোদনের সময় দেওয়া হবে",
    roles: "যেভাবে যুক্ত হতে চান",
    remarks: "আবেদনকারীর মন্তব্য",
    profile: "পূর্ণ প্রোফাইল",
    idProof: "পরিচয়ের প্রমাণ",
    idProofMissing: "দেওয়া হয়নি",
    idProofUnread: "ফাইলটি খোলা যায়নি",
    viewIdProof: "প্রমাণ দেখুন",
    receipt: "পেমেন্টের রসিদ",
    receiptMissing: "রসিদ ছাড়াই জমা পড়েছে",
    viewReceipt: "রসিদ দেখুন",
    method: "মাধ্যম",
    paidFrom: "যে নম্বর থেকে",
    months: (n: string) => `${n} মাস`,
    year: "১ বছর",
    admission: "ভর্তি ফি সহ",
    donation: "অনুদান (আবেদনকারীর লেখা)",
    check: "রসিদের টাকার পরিমাণ, প্রাপক ও TrxID মিলিয়ে দেখুন।",
    checkNoReceipt:
      "অ্যাকাউন্টের লেনদেনে এই TrxID ও টাকার পরিমাণ মিলিয়ে দেখুন।",
    reason: "ফেরত দেওয়ার কারণ",
    reasonHint:
      "আবেদনকারী এটি নিজের অ্যাকাউন্টে দেখতে পাবেন এবং আবার পেমেন্ট জমা দিতে পারবেন। সদস্যপদ চালু হবে না।",
    reasonPlaceholder: "যেমন: রসিদ অস্পষ্ট / টাকার পরিমাণ মেলেনি",
    approve: "অনুমোদন করে আইডি চালু করুন",
    approveRenewal: "নবায়ন অনুমোদন করুন",
    reject: "আবেদন ফেরত দিন",
    rejectShort: "ফেরত",
    confirmReject: "ফেরত নিশ্চিত করুন",
    cancel: "বাতিল",
    cardTitle: "পরিচয়পত্রের লাইভ প্রিভিউ",
    cardHint:
      "অনুমোদনের পর সদস্য এই কার্ডই পাবেন। সদস্য নম্বর ও মেয়াদ অনুমোদনের সময় বসবে।",
    onApproval: "অনুমোদন করলে যা হবে",
    newId: "পরের সদস্য নম্বরটি এই সদস্যকে দেওয়া হবে",
    keepsId: (code: string) => `সদস্য নম্বর ${code} বহাল থাকবে`,
    activeFor: (months: string, until: string) =>
      `${months} মাসের সাধারণ সদস্যপদ চালু হবে; আজ অনুমোদন করলে মেয়াদ ${until} পর্যন্ত`,
    lifetime: "আজীবন সদস্য হবেন, মেয়াদ শেষ হবে না",
    cardReady:
      "সদস্য নিজের অ্যাকাউন্ট থেকে QR সহ পরিচয়পত্র ডাউনলোড ও প্রিন্ট করতে পারবেন",
    receiptAccepted: "তাঁর রসিদে “গৃহীত” দেখাবে",
    noMessage: "কোনো SMS বা ইমেইল যায় না। সিদ্ধান্তটি নিজে জানিয়ে দিন:",
    call: "কল",
    whatsapp: "WhatsApp",
    approved: (name: string) => `${name}-এর সদস্যপদ চালু হয়েছে।`,
    viewCard: "পরিচয়পত্র দেখুন",
    rejected: (name: string) => `${name}-এর আবেদন ফেরত দেওয়া হয়েছে।`,
  },
  en: {
    title: "Member approval & ID card preview",
    position: (i: string, n: string) => `Application ${i} of ${n}`,
    close: "Close",
    previous: "Previous application",
    next: "Next application",
    submitted: "Submitted",
    waiting: (d: string) => `Waiting ${d} ${d === "1" ? "day" : "days"}`,
    today: "Came in today",
    applicant: "Applicant details",
    district: "District",
    profession: "Profession",
    phone: "Phone",
    email: "Email",
    blood: "Blood group",
    registered: "Registered",
    memberId: "Member ID",
    noMemberId: "Given on approval",
    roles: "Involvement",
    remarks: "Applicant's comments",
    profile: "Full profile",
    idProof: "Proof of identity",
    idProofMissing: "Not given",
    idProofUnread: "The file could not be opened",
    viewIdProof: "View proof",
    receipt: "Payment receipt",
    receiptMissing: "Sent without a receipt",
    viewReceipt: "View receipt",
    method: "Method",
    paidFrom: "Paid from",
    months: (n: string) => `${n} ${n === "1" ? "month" : "months"}`,
    year: "1 year",
    admission: "incl. admission fee",
    donation: "Donation (as the applicant stated)",
    check: "Match the amount, recipient and TrxID on the receipt.",
    checkNoReceipt: "Find this TrxID and amount in the account's transactions.",
    reason: "Reason for returning it",
    reasonHint:
      "The applicant sees this in their account and can send a payment again. The membership stays off.",
    reasonPlaceholder: "e.g. Receipt unclear / amount doesn't match",
    approve: "Approve & activate ID",
    approveRenewal: "Approve renewal",
    reject: "Return application",
    rejectShort: "Return",
    confirmReject: "Confirm return",
    cancel: "Cancel",
    cardTitle: "Live ID card preview",
    cardHint:
      "The card the member gets once approved. The member ID and validity are set on approval.",
    onApproval: "What approving does",
    newId: "Gives this member the next member ID",
    keepsId: (code: string) => `Keeps member ID ${code}`,
    activeFor: (months: string, until: string) =>
      `Starts ${months} ${months === "1" ? "month" : "months"} of general membership; until ${until} if approved today`,
    lifetime: "Makes them a lifetime member, with no end date",
    cardReady:
      "Lets them download and print their ID card, with its QR, from their account",
    receiptAccepted: "Marks their receipt as accepted",
    noMessage: "No SMS or email goes out. Tell them yourself:",
    call: "Call",
    whatsapp: "WhatsApp",
    approved: (name: string) => `${name}'s membership is now active.`,
    viewCard: "View ID card",
    rejected: (name: string) => `${name}'s application was returned.`,
  },
};

const EASE = [0.2, 0, 0, 1] as const;
/** How long an application is on screen before a decision counts. */
const SETTLE_MS = 700;

export type ApprovalOutcome = {
  id: string;
  kind: "approved" | "rejected";
  message: string;
  /** To the card an approval just issued. */
  card: { href: string; label: string } | null;
};

/**
 * One waiting application laid out for a decision: who is applying, the proof
 * beside the claim, and the card an approval would issue. A native modal
 * dialog, so focus, Escape and the inert page come from the browser.
 *
 * Results are shown inside it (`flash`, and the error line): a toast would
 * sit under the dialog's backdrop.
 */
export function ApprovalDialog({
  item,
  index,
  total,
  intent,
  flash,
  onClose,
  onPrevious,
  onNext,
  onDone,
}: {
  item: QueueItem | null;
  index: number;
  total: number;
  /** Which row button opened it: "reject" starts in the reason field. */
  intent: "approve" | "reject";
  /** What the last decision did, said above the next application. */
  flash: ApprovalOutcome | null;
  onClose: () => void;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onDone: (outcome: ApprovalOutcome) => void;
}) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const ref = useRef<HTMLDialogElement>(null);
  const number = (n: number) =>
    n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
  }, [item]);

  // Each application starts at its top, where the last decision's result is said.
  const scroller = useRef<HTMLDivElement>(null);
  const itemId = item?.id;
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [itemId]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      aria-labelledby="approval-title"
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden rounded-3xl bg-surface p-0 text-foreground shadow-2xl backdrop:bg-brand-950/70 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      {item && (
        <MotionConfig reducedMotion="user">
          <header className="flex items-center gap-3 border-b border-ink-200 bg-surface px-4 py-3 sm:px-6">
            <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 sm:grid">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                id="approval-title"
                className="truncate font-sans text-base font-semibold text-ink-900 sm:text-lg"
              >
                {t.title}
              </h2>
              <p className="text-xs text-ink-600">
                {t.position(number(index + 1), number(total))}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t.previous}
                disabled={!onPrevious}
                onClick={onPrevious ?? undefined}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t.next}
                disabled={!onNext}
                onClick={onNext ?? undefined}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t.close}
                onClick={() => ref.current?.close()}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
          </header>

          <div
            ref={scroller}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-surface-sunken"
          >
            <div aria-live="polite">
              <AnimatePresence initial={false}>
                {flash && (
                  <motion.p
                    key={flash.id}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="overflow-hidden bg-success-soft text-sm font-medium text-success"
                  >
                    <span className="flex flex-wrap items-center gap-x-2 px-4 py-1 sm:px-6">
                      <CircleCheck
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="py-1.5">{flash.message}</span>
                      {flash.card && (
                        <Link
                          href={flash.card.href}
                          className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold underline underline-offset-4"
                        >
                          <IdCard className="size-4" aria-hidden="true" />
                          {flash.card.label}
                        </Link>
                      )}
                    </span>
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Keyed on the application: the reason typed for one never carries to the next. */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.22, ease: EASE }}
              >
                <Application
                  item={item}
                  intent={intent}
                  hasNext={Boolean(onNext)}
                  onNext={onNext}
                  onDone={onDone}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </MotionConfig>
      )}
    </dialog>
  );
}

const panel = "rounded-2xl bg-surface p-4 shadow-xs ring-1 ring-ink-200 sm:p-5";
const eyebrow =
  "flex items-center gap-2 font-sans text-sm font-semibold text-ink-900";

function Application({
  item,
  intent,
  hasNext,
  onNext,
  onDone,
}: {
  item: QueueItem;
  intent: "approve" | "reject";
  hasNext: boolean;
  onNext: (() => void) | null;
  onDone: (outcome: ApprovalOutcome) => void;
}) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const number = (n: number) =>
    n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(intent === "reject");
  const [error, setError] = useState<string | null>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const lifetime = item.plan === "lifetime";

  useEffect(() => {
    if (confirming) reasonField.current?.focus();
  }, [confirming]);

  // A decision can't be the same click that brought the application up: a
  // double-click on a row's Approve lands on the footer button, and so does a
  // second click after deciding the one before. Approval hands out a member
  // number, so the first moments of each application take no decision.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const run = (kind: ApprovalOutcome["kind"]) => {
    if (performance.now() - shownAt.current < SETTLE_MS) return;
    startTransition(async () => {
      setError(null);
      const result =
        kind === "approved" ? await approveMemberPayment(item.id) : await rejectMemberPayment(item.id, reason);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone({
        id: item.id,
        kind,
        message:
          kind === "approved" ? t.approved(item.name) : t.rejected(item.name),
        card:
          kind === "approved" && item.memberId
            ? { href: `/admin/members/${item.memberId}#card`, label: t.viewCard }
            : null,
      });
    });
  };

  const facts: { label: string; value: React.ReactNode; wide?: boolean }[] = [
    { label: t.district, value: item.district ?? "—" },
    { label: t.profession, value: item.profession ?? "—" },
    { label: t.blood, value: item.bloodGroup ?? "—" },
    { label: t.registered, value: item.registered ?? "—" },
    {
      label: t.phone,
      value: item.phone ? (
        <a
          href={`tel:${item.phone}`}
          className="tabular-nums text-brand-700 hover:underline"
        >
          {item.phone}
        </a>
      ) : (
        "—"
      ),
    },
    {
      label: t.email,
      wide: true,
      value: item.email ? (
        <a
          href={`mailto:${item.email}`}
          title={item.email}
          className="block truncate text-brand-700 hover:underline"
        >
          {item.email}
        </a>
      ) : (
        "—"
      ),
    },
    {
      label: t.memberId,
      value: item.memberCode ? (
        <span className="font-mono text-sm">{item.memberCode}</span>
      ) : (
        <span className="text-ink-600">{t.noMemberId}</span>
      ),
    },
  ];

  const period = item.months
    ? item.months === 12
      ? t.year
      : t.months(number(item.months))
    : null;

  return (
    <>
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-6">
        <div className="min-w-0 space-y-4">
          <section className={panel}>
            <div className="flex items-start gap-4">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-surface-sunken ring-2 ring-brand-100 sm:size-20">
                {item.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.photoUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound
                    className="absolute inset-0 m-auto size-8 text-ink-300"
                    aria-hidden="true"
                  />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-2xl leading-snug text-ink-900">
                  {item.name}
                </h3>
                {item.nameEn && (
                  <p className="text-sm text-ink-600">{item.nameEn}</p>
                )}
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-600">
                  <PlanPill plan={item.plan} label={item.planLabel} />
                  <span>
                    {t.submitted} {item.submitted}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                      item.waitingDays >= 3
                        ? "bg-warning-soft text-warning"
                        : "bg-ink-100 text-ink-700",
                    )}
                  >
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    {item.waitingDays
                      ? t.waiting(number(item.waitingDays))
                      : t.today}
                  </span>
                </p>
              </div>
              {item.memberId && (
                <Link
                  href={`/admin/members/${item.memberId}`}
                  className="hidden shrink-0 items-center gap-1 text-sm font-medium text-brand-700 hover:underline sm:inline-flex"
                >
                  {t.profile}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>

            <h4 className="sr-only">{t.applicant}</h4>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-ink-100 pt-4 sm:grid-cols-4">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className={cn("min-w-0", fact.wide && "col-span-2")}
                >
                  <dt className="text-2xs font-medium text-ink-500">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-900">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            {item.roles.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <span className="me-1 text-2xs font-medium text-ink-500">
                  {t.roles}
                </span>
                {item.roles.map((role) => (
                  <span
                    key={role}
                    className="rounded-full bg-brand-50 px-2.5 py-1 text-2xs font-semibold text-brand-800"
                  >
                    {role}
                  </span>
                ))}
              </div>
            )}
            {item.remarks && (
              <blockquote className="mt-4 rounded-xl bg-surface-sunken px-3.5 py-3 text-sm text-ink-800">
                <span className="block text-2xs font-medium text-ink-500">
                  {t.remarks}
                </span>
                <span className="mt-1 block whitespace-pre-line">
                  {item.remarks}
                </span>
              </blockquote>
            )}
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className={panel}>
              <h4 className={eyebrow}>
                <IdCard className="size-4 text-brand-700" aria-hidden="true" />
                {t.idProof}
              </h4>
              <Evidence
                url={item.idProofUrl}
                isPdf={item.idProofIsPdf}
                missing={item.hasIdProof ? t.idProofUnread : t.idProofMissing}
                action={t.viewIdProof}
                caption={item.idProofLabel}
              />
            </section>

            <section className={panel}>
              <h4 className={eyebrow}>
                <ReceiptText
                  className="size-4 text-brand-700"
                  aria-hidden="true"
                />
                {t.receipt}
              </h4>
              <Evidence
                url={item.receiptUrl}
                isPdf={item.receiptIsPdf}
                missing={t.receiptMissing}
                action={t.viewReceipt}
                caption={null}
              />
            </section>
          </div>

          <section className={panel}>
            <h4 className={eyebrow}>
              <CreditCard
                className="size-4 text-brand-700"
                aria-hidden="true"
              />
              {item.planLabel}
              {period && (
                <span className="font-normal text-ink-600">· {period}</span>
              )}
              {item.admission && (
                <span className="font-normal text-ink-600">
                  · {t.admission}
                </span>
              )}
            </h4>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <p>
                <span className="block font-display text-4xl leading-none text-brand-900">
                  {item.amount}
                </span>
                {lifetime && (
                  <span className="mt-1.5 block text-xs text-ink-600">
                    {t.donation}
                  </span>
                )}
              </p>
              <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm">
                <dt className="text-ink-500">TrxID</dt>
                <dd className="font-mono font-semibold text-ink-900">
                  {item.trxId}
                </dd>
                <dt className="text-ink-500">{t.method}</dt>
                <dd className="text-ink-900">{item.method}</dd>
                {item.paidFrom && (
                  <>
                    <dt className="text-ink-500">{t.paidFrom}</dt>
                    <dd className="tabular-nums text-ink-900">
                      {item.paidFrom}
                    </dd>
                  </>
                )}
              </dl>
            </div>
            <p className="mt-3 border-t border-ink-100 pt-3 text-xs text-ink-600">
              {item.hasReceipt ? t.check : t.checkNoReceipt}
            </p>
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          {item.card && (
            <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 p-4 sm:p-6">
              {/* Lit softly from above, like the membership pages' navy band. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-64 w-[120%] -translate-x-1/2 rounded-full bg-brand-600/35 blur-3xl"
              />
              <h4 className="flex items-center gap-2 font-sans text-sm font-semibold text-white">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-success-line opacity-75 motion-reduce:hidden" />
                  <span className="relative inline-flex size-2 rounded-full bg-success-line" />
                </span>
                {t.cardTitle}
              </h4>
              <motion.div
                className="mt-4"
                style={{ transformPerspective: 1200 }}
                initial={{ opacity: 0, rotateX: 14, y: 16 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 120,
                  damping: 17,
                  delay: 0.1,
                }}
              >
                <MemberCardPreview
                  data={item.card}
                  alt={item.cardAlt}
                  preparing={item.cardPreparing}
                  failed={item.cardFailed}
                />
              </motion.div>
              <p className="mt-4 text-xs text-brand-100">{t.cardHint}</p>
            </section>
          )}

          <section className={cn(panel, "bg-brand-50/60 ring-brand-200")}>
            <h4 className={eyebrow}>
              <BadgeCheck
                className="size-4 text-brand-700"
                aria-hidden="true"
              />
              {t.onApproval}
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-800">
              {[
                item.memberCode ? t.keepsId(item.memberCode) : t.newId,
                lifetime
                  ? t.lifetime
                  : item.months && item.activeUntil
                    ? t.activeFor(number(item.months), item.activeUntil)
                    : null,
                t.cardReady,
                t.receiptAccepted,
              ]
                .filter((line): line is string => Boolean(line))
                .map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-1 size-3.5 shrink-0 text-brand-700"
                      aria-hidden="true"
                    />
                    {line}
                  </li>
                ))}
            </ul>
            {item.phone && (
              <div className="mt-4 border-t border-brand-200 pt-3">
                <p className="text-xs text-ink-700">{t.noMessage}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <a
                    href={`tel:${item.phone}`}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-ink-300 bg-surface px-4 text-sm font-medium text-ink-800 transition-ui hover:border-brand-400 hover:text-brand-800"
                  >
                    <Phone className="size-4" aria-hidden="true" />
                    {t.call}
                  </a>
                  <a
                    href={`https://wa.me/88${item.phone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-ink-300 bg-surface px-4 text-sm font-medium text-ink-800 transition-ui hover:border-brand-400 hover:text-brand-800"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    {t.whatsapp}
                  </a>
                  {item.email && (
                    <a
                      href={`mailto:${item.email}`}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-ink-300 bg-surface px-4 text-sm font-medium text-ink-800 transition-ui hover:border-brand-400 hover:text-brand-800"
                    >
                      <Mail className="size-4" aria-hidden="true" />
                      {t.email}
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* The decision stays in view however long the application is. */}
      <footer className="sticky bottom-0 z-10 border-t border-ink-200 bg-surface/95 px-4 py-3 backdrop-blur-md sm:px-6">
        {error && (
          <p
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            {error}
          </p>
        )}
        {confirming ? (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="min-w-0">
              <label
                htmlFor={`reason-${item.id}`}
                className="block text-sm font-semibold text-ink-900"
              >
                {t.reason}
              </label>
              <p
                id={`reason-hint-${item.id}`}
                className="mt-0.5 text-xs text-ink-600"
              >
                {t.reasonHint}
              </p>
              <textarea
                ref={reasonField}
                id={`reason-${item.id}`}
                aria-describedby={`reason-hint-${item.id}`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                rows={2}
                placeholder={t.reasonPlaceholder}
                className="mt-2 w-full rounded-xl border border-input bg-surface px-3 py-2 text-sm outline-none transition-ui hover:border-ink-400 focus:border-brand-600"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={pending}
                onClick={() => run("rejected")}
              >
                {pending ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <X aria-hidden="true" />
                )}
                {t.confirmReject}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                {t.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="me-auto w-full min-w-0 text-sm text-ink-700 sm:w-auto sm:py-1">
              <span className="font-display text-xl text-brand-900">
                {item.amount}
              </span>
              <span className="ms-2 text-ink-500">TrxID</span>{" "}
              <span className="font-mono font-semibold text-ink-900">
                {item.trxId}
              </span>
            </p>
            {hasNext && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={onNext ?? undefined}
                // On a phone the arrows in the header do this; the footer keeps to the decision.
                className="hidden sm:inline-flex"
              >
                {t.next}
                <ArrowRight aria-hidden="true" />
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirming(true)}
              className="border-danger-line text-danger hover:border-danger hover:bg-danger-soft"
            >
              <X aria-hidden="true" />
              <span className="sm:hidden">{t.rejectShort}</span>
              <span className="hidden sm:inline">{t.reject}</span>
            </Button>
            <Button
              type="button"
              disabled={pending}
              onClick={() => run("approved")}
              className="flex-1 sm:flex-none"
            >
              {pending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Check aria-hidden="true" />
              )}
              {item.memberCode ? t.approveRenewal : t.approve}
            </Button>
          </div>
        )}
      </footer>
    </>
  );
}

/** Navy for a general membership, gold for a lifetime one: the colours of the two cards. */
export function PlanPill({
  plan,
  label,
  className,
}: {
  plan: QueueItem["plan"];
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-2xs font-semibold whitespace-nowrap",
        plan === "lifetime"
          ? "bg-gold-100 text-gold-800 ring-1 ring-gold-300"
          : "bg-brand-100 text-brand-800",
        className,
      )}
    >
      {label}
    </span>
  );
}

/** A thumbnail of an uploaded file, opening the full thing in a new tab. */
function Evidence({
  url,
  isPdf,
  missing,
  action,
  caption,
}: {
  url: string | null;
  isPdf: boolean;
  missing: string;
  action: string;
  caption: string | null;
}) {
  if (!url) {
    return (
      <p className="mt-3 flex h-36 items-center justify-center rounded-xl border border-dashed border-ink-300 px-3 text-center text-sm text-ink-600">
        {missing}
      </p>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="group mt-3 block overflow-hidden rounded-xl border border-ink-200 bg-surface-sunken transition-ui hover:border-brand-400"
    >
      {isPdf ? (
        <span className="flex h-36 flex-col items-center justify-center gap-1 text-sm text-ink-600">
          <FileText className="size-7" aria-hidden="true" />
          PDF
        </span>
      ) : (
        // A signed, expiring link to a private object: not for next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          className="h-36 w-full object-contain transition-ui group-hover:scale-[1.03]"
        />
      )}
      <span className="flex min-h-11 items-center justify-center gap-1.5 border-t border-ink-200 bg-surface px-2 text-center text-xs font-semibold text-brand-700">
        {caption ? `${caption} · ${action}` : action}
        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
    </a>
  );
}
