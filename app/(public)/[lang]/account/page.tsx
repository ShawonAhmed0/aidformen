import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, BellRing, ChevronRight, Clock, IdCard, Receipt as ReceiptIcon, UserRound } from "lucide-react";

import { MemberProfileForm } from "@/components/members/MemberProfileForm";
import { PaymentForm } from "@/components/members/PaymentForm";
import { SignOutButton } from "@/components/members/SignOutButton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { getMembershipSettings, getMyMembership } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { formatDhakaDate, formatTaka, membershipCopy } from "@/lib/i18n/membership";
import {
  hasIdCard,
  isExpiringSoon,
  memberStanding,
  needsCardDetails,
  paymentMethodLabels,
  planLabels,
  type PaidPlan,
} from "@/lib/types/members";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: membershipCopy[lang].account.title, robots: { index: false, follow: false } };
}

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ pay?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { pay } = await searchParams;

  const [mine, settings] = await Promise.all([getMyMembership(), getMembershipSettings()]);
  // The proxy already sends signed-out visitors to the login; this covers a
  // session that ended between the two.
  if (!mine) redirect(`/${lang}/login`);

  const t = membershipCopy[lang];
  const { member, payments } = mine;

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl tracking-tight text-brand-900">{t.account.title}</h1>
      <SignOutButton locale={lang} label={t.account.signOut} />
    </div>
  );

  if (!member) {
    return (
      <main className="bg-surface-sunken py-10 sm:py-14">
        <Container className="max-w-3xl space-y-6">
          {header}
          <Card padded="lg">
            <h2 className="text-xl text-ink-900">{t.account.completeTitle}</h2>
            <p className="mt-1 text-sm text-ink-600">{t.account.completeBody}</p>
            <div className="mt-6">
              <MemberProfileForm
                locale={lang}
                member={null}
                email={mine.email}
                prefill={mine.prefill}
                // ?pay= is set when a paid sign-up didn't finish.
                photoRequired={pay === "general" || pay === "lifetime"}
                cardRequired={pay === "general" || pay === "lifetime"}
              />
            </div>
          </Card>
        </Container>
      </main>
    );
  }

  const payingFor = pay === "lifetime" || pay === "general" ? pay : null;
  // A free member moving to a paid plan: the profile form then asks for what
  // the card needs, instead of calling it optional.
  const cardRequired = Boolean(payingFor) && needsCardDetails(member);
  const standing = memberStanding(member);
  const pending = payments.find((p) => p.status === "pending");
  const hasApproved = payments.some((p) => p.status === "approved");
  const payable: PaidPlan[] = standing === "lifetime" ? [] : ["general", "lifetime"];
  const payTitle =
    standing === "free" ? t.pay.becomeTitle : standing === "lifetime" ? t.pay.upgradeTitle : t.pay.renewTitle;
  const name = lang === "en" ? member.full_name_en || member.full_name : member.full_name;
  const designation = lang === "en" ? member.designation_en || member.designation : member.designation;

  return (
    <main className="bg-surface-sunken py-10 sm:py-14">
      <Container className="max-w-3xl space-y-6">
        {header}

        <Card padded="lg">
          <div className="flex items-start gap-4">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-ink-200 bg-surface-sunken">
              {member.photo_url ? (
                <Image src={member.photo_url} alt="" fill sizes="80px" className="object-cover" />
              ) : (
                <UserRound className="absolute inset-0 m-auto size-9 text-ink-300" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="text-xl text-ink-900">{name}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={standing === "expired" ? "warning" : standing === "free" ? "neutral" : "success"}>
                  {standing !== "free" && <BadgeCheck aria-hidden="true" />}
                  {planLabels[member.plan][lang]}
                </Badge>
                {designation && <Badge tone="brand">{designation}</Badge>}
              </div>
              <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div>
                  <dt className="inline text-ink-500">{t.account.memberId}: </dt>
                  <dd className="inline font-semibold tabular-nums text-ink-900">
                    {member.member_code ?? <span className="font-normal text-ink-500">{t.account.noMemberId}</span>}
                  </dd>
                </div>
                <div className="text-ink-700">
                  {standing === "lifetime" && t.account.lifetime}
                  {standing === "active" && member.expires_at && t.account.validUntil(formatDhakaDate(member.expires_at, lang))}
                  {standing === "expired" && member.expires_at && (
                    <span className="text-warning">{t.account.expiredOn(formatDhakaDate(member.expires_at, lang))}</span>
                  )}
                </div>
              </dl>
              {standing === "free" && <p className="text-sm text-ink-600">{t.account.freeNote}</p>}
            </div>
          </div>
        </Card>

        {!pending && member.expires_at && (isExpiringSoon(member) || standing === "expired") && (
          <div role="status" className="flex gap-3 rounded-xl border border-warning-line bg-warning-soft p-5">
            <BellRing className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink-900">
                {standing === "expired"
                  ? t.reminder.expiredTitle(formatDhakaDate(member.expires_at, lang))
                  : t.reminder.soonTitle(formatDhakaDate(member.expires_at, lang))}
              </p>
              <p className="mt-1 text-sm text-ink-700">
                {standing === "expired" ? t.reminder.expiredBody : t.reminder.soonBody}
              </p>
              <a href="#renew" className={buttonVariants({ size: "md", className: "mt-3" })}>
                {t.reminder.renew}
              </a>
            </div>
          </div>
        )}

        {hasIdCard(member) && (
          <Link
            href={`/${lang}/account/card`}
            className="flex min-h-11 items-center gap-4 rounded-xl border border-ink-200 bg-surface p-5 transition-ui hover:border-brand-300"
          >
            <IdCard className="size-8 shrink-0 text-brand-700" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink-900">{t.card.open}</span>
              <span className="block text-sm text-ink-600">{t.card.openHint}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-ink-400" aria-hidden="true" />
          </Link>
        )}

        {pending ? (
          <Card padded="lg" tone="sunken" className="border-warning-line">
            <h2 className="flex items-center gap-2 text-lg text-ink-900">
              <Clock className="size-5 text-warning" aria-hidden="true" />
              {t.account.pendingTitle}
            </h2>
            <p className="mt-2 text-sm text-ink-700">
              {t.account.pendingBody(formatTaka(pending.amount, lang), pending.trx_id)}
            </p>
            <Link
              href={`/${lang}/account/receipt/${pending.id}`}
              className={buttonVariants({ variant: "outline", className: "mt-3" })}
            >
              <ReceiptIcon aria-hidden="true" />
              {t.receipt.open}
            </Link>
          </Card>
        ) : (
          payable.length > 0 && (
            <Card padded="lg" id="renew" className="scroll-mt-24">
              <h2 className="flex items-center gap-2 text-xl text-ink-900">
                <IdCard className="size-5 text-brand-700" aria-hidden="true" />
                {payTitle}
              </h2>
              <div className="mt-6">
                {needsCardDetails(member) ? (
                  <div className="rounded-lg border border-brand-200 bg-brand-50 p-4">
                    <p className="font-semibold text-brand-900">{t.account.cardDetailsTitle}</p>
                    <p className="mt-1 text-sm text-brand-900">{t.account.cardDetailsBody}</p>
                    <Link
                      href={`/${lang}/account?pay=${payingFor ?? "general"}#profile`}
                      className={buttonVariants({ size: "md", className: "mt-3" })}
                    >
                      {t.account.cardDetailsAction}
                    </Link>
                  </div>
                ) : (
                  <PaymentForm
                    locale={lang}
                    settings={settings}
                    plans={payable}
                    defaultPlan={pay === "lifetime" ? "lifetime" : "general"}
                    withAdmission={!member.member_code && !hasApproved}
                  />
                )}
              </div>
            </Card>
          )
        )}

        <Card padded="lg">
          <h2 className="text-xl text-ink-900">{t.account.historyTitle}</h2>
          {payments.length === 0 ? (
            <p className="mt-3 text-sm text-ink-500">{t.account.noPayments}</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink-100">
              {payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-ink-900">
                      {planLabels[payment.plan][lang]} · {formatTaka(payment.amount, lang)}
                    </p>
                    <p className="text-ink-500">
                      {formatDhakaDate(payment.created_at, lang)} · {paymentMethodLabels[payment.method][lang]} ·{" "}
                      <span className="font-mono">{payment.trx_id}</span>
                    </p>
                    {payment.status === "rejected" && payment.reject_reason && (
                      <p className="text-danger">{t.account.rejectedReason(payment.reject_reason)}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      tone={payment.status === "approved" ? "success" : payment.status === "rejected" ? "danger" : "warning"}
                      size="sm"
                    >
                      {t.account.status[payment.status]}
                    </Badge>
                    <Link
                      href={`/${lang}/account/receipt/${payment.id}`}
                      className="inline-flex min-h-11 items-center font-medium text-brand-700 hover:underline"
                    >
                      {t.receipt.openShort}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card padded="lg" id="profile" className="scroll-mt-24">
          <h2 className="text-xl text-ink-900">{t.account.profileTitle}</h2>
          <div className="mt-6">
            <MemberProfileForm
              locale={lang}
              member={member}
              email={mine.email}
              photoRequired={member.plan !== "free" || cardRequired}
              cardRequired={cardRequired}
            />
          </div>
        </Card>
      </Container>
    </main>
  );
}
