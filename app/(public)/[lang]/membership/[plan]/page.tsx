import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BellRing,
  CircleMinus,
  ClipboardCheck,
  Clock,
  IdCard,
  Landmark,
  MessageSquareText,
  Newspaper,
  PenLine,
  QrCode,
  RefreshCw,
  Scale,
  Sparkles,
  Vote,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { AccountLink } from "@/components/members/AccountLink";
import { BandGlow } from "@/components/members/BandGlow";
import { PlanStage } from "@/components/members/PlanStage";
import { ReadMoreDialog } from "@/components/members/ReadMoreDialog";
import { Reveal } from "@/components/members/Reveal";
import { SampleCard } from "@/components/members/SampleCard";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getMembershipSettings } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { membershipCopy } from "@/lib/i18n/membership";
import { membershipCompare } from "@/lib/i18n/membership-compare";
import { planPrices } from "@/lib/members/plan-price";
import { pageMetadata } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { memberPlans, type MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

const isPlan = (value: string): value is MemberPlan =>
  (memberPlans as readonly string[]).includes(value);

export function generateStaticParams() {
  return memberPlans.map((plan) => ({ plan }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; plan: string }>;
}): Promise<Metadata> {
  const { lang, plan } = await params;
  if (!isLocale(lang) || !isPlan(plan)) return {};
  const own = membershipCompare[lang].plans[plan];
  const { name } = membershipCopy[lang].plans[plan];
  return pageMetadata({
    lang,
    path: (locale) => `/${locale}/membership/${plan}`,
    title: name === own.title ? name : `${name}: ${own.title}`,
    description: own.forWhom,
  });
}

/** One per item of the foundation's details, in their order (membership-compare.ts). */
const benefitIcons: Record<MemberPlan, LucideIcon[]> = {
  free: [Wallet, BellRing, MessageSquareText, PenLine, CircleMinus],
  general: [RefreshCw, QrCode, Newspaper, Vote, Scale],
  lifetime: [ClipboardCheck, Award, Sparkles, BadgeCheck, Landmark],
};
/** The free plan's last item is what it leaves out, so it isn't drawn as a benefit. */
const limitItem: Partial<Record<MemberPlan, number>> = { free: 4 };
/** Follows the rows of the at-a-glance table. */
const glanceIcons: LucideIcon[] = [Sparkles, IdCard, Vote, PenLine, Clock];

/** Each plan in the colours of its card: teal, navy, gold. */
const tone: Record<MemberPlan, { chip: string; step: string }> = {
  free: { chip: "bg-brand-50 text-brand-700", step: "bg-brand-600 text-white" },
  general: { chip: "bg-brand-100 text-brand-800", step: "bg-brand-800 text-white" },
  lifetime: { chip: "bg-gold-100 text-gold-800", step: "bg-gold-400 text-brand-950" },
};

const joinButton = cn(
  buttonVariants({ variant: "accent", size: "lg" }),
  "h-auto min-h-13 px-6 py-2 text-center whitespace-normal",
);
const popupHeading = "font-display text-2xl leading-snug text-brand-900";

/**
 * One membership: its card, its price and the short answers, with the full
 * explanation behind "Read more" (the client's choice, Dec 2026: the text
 * below made the page too long). The free plan's page is what "Membership"
 * opens (nav, footer); /membership itself redirects here. Static.
 */
export default async function MembershipPlanPage({
  params,
}: {
  params: Promise<{ lang: string; plan: string }>;
}) {
  const { lang, plan } = await params;
  if (!isLocale(lang) || !isPlan(plan)) notFound();

  const settings = await getMembershipSettings();
  const t = membershipCompare[lang];
  const { plans, page } = membershipCopy[lang];
  const own = t.plans[plan];
  const prices = planPrices(settings, lang);
  const price = prices[plan];
  const joinHref = `/${lang}/join?plan=${plan}`;
  // A sample card's QR opens the join form for its plan, so a scan lands somewhere real.
  const joinUrl = (option: MemberPlan) =>
    `${SITE_ORIGIN}/${lang}/join?plan=${option}`;
  const digit = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const look = tone[plan];

  return (
    <main className="bg-surface-sunken">
      <section className="relative isolate overflow-hidden bg-brand-950 pb-24 sm:pb-28">
        <BandGlow className="-z-10" />
        <Container className="max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-end pt-4 sm:pt-6">
            <AccountLink
              locale={lang}
              login={t.login}
              account={t.myAccount}
              hint={page.haveAccount}
              solid
            />
          </div>

          <PlanStage
            plan={plan}
            index={memberPlans.indexOf(plan)}
            options={memberPlans.map((option) => ({
              href: `/${lang}/membership/${option}`,
              label: plans[option].name,
            }))}
            switchLabel={t.detail.switchLabel}
            caption={t.sampleNote}
            card={
              <SampleCard
                plan={plan}
                locale={lang}
                copy={t.sample}
                url={joinUrl(plan)}
              />
            }
            copy={[
              // Left out where the foundation's title is the same words.
              plans[plan].name !== own.title && (
                <p key="name" className="text-sm font-semibold text-brand-200">
                  {plans[plan].name}
                </p>
              ),
              <h1
                key="title"
                className="mt-2 text-3xl leading-snug text-white sm:text-5xl sm:leading-tight"
              >
                {own.title}
              </h1>,
              <p key="who" className="mt-4 max-w-xl text-lg text-brand-100">
                {own.forWhom}
              </p>,
              <p key="price" className="mt-6">
                <span
                  className={cn(
                    "block font-display text-4xl leading-tight",
                    plan === "lifetime" ? "text-gold-200" : "text-white",
                  )}
                >
                  {price.main}
                </span>
                <span className="mt-1 block text-sm text-brand-200">
                  {price.note}
                </span>
              </p>,
              <Link
                key="join"
                href={joinHref}
                className={cn(joinButton, "mt-7")}
              >
                {own.apply}
                <ArrowRight aria-hidden="true" />
              </Link>,
            ].filter(Boolean)}
          />
        </Container>
      </section>

      <Container className="max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <Reveal delay={0.3} className="relative -mt-14">
          <section
            aria-labelledby="glance"
            className="overflow-hidden rounded-2xl shadow-lg ring-1 ring-ink-200"
          >
            <h2 id="glance" className="sr-only">
              {t.detail.glance}
            </h2>
            {/* The 1px gaps over the ink background are the dividers. */}
            <dl className="grid gap-px bg-ink-200 sm:grid-cols-2 lg:grid-cols-5">
              {t.rows.map((row, i) => {
                const Icon = glanceIcons[i] ?? Sparkles;
                return (
                  <div
                    key={row.label}
                    className="flex items-start gap-3 bg-surface px-5 py-4 sm:last:col-span-2 lg:flex-col lg:gap-2.5 lg:py-5 lg:last:col-span-1"
                  >
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-lg",
                        look.chip,
                      )}
                    >
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-xs text-ink-600">{row.label}</dt>
                      <dd className="mt-0.5 leading-snug font-medium text-ink-900">
                        {row[plan]}
                      </dd>
                    </div>
                  </div>
                );
              })}
            </dl>
            <div className="border-t border-ink-200 bg-surface px-5 py-5 text-center">
              <ReadMoreDialog
                label={t.detail.readMore}
                closeLabel={t.detail.close}
                title={plans[plan].name}
                note={`${price.main} · ${price.note}`}
                footer={
                  <Link href={joinHref} className={cn(joinButton, "w-full")}>
                    {own.apply}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                }
              >
                <section aria-labelledby="gets">
                  <h3 id="gets" className={popupHeading}>
                    {t.detail.gets}
                  </h3>
                  <div className="mt-5 space-y-6">
                    {own.details.map((item, i) => {
                      const Icon = benefitIcons[plan][i] ?? Sparkles;
                      const left = i === limitItem[plan];
                      return (
                        <div key={item.title} className="flex gap-4">
                          <span
                            className={cn(
                              "grid size-9 shrink-0 place-items-center rounded-lg",
                              left ? "bg-ink-100 text-ink-600" : look.chip,
                            )}
                          >
                            <Icon className="size-4.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <h4 className="font-sans text-lg leading-snug font-semibold text-ink-900">
                              {item.title}
                            </h4>
                            <p className="mt-1.5 text-ink-700">{item.body}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section
                  aria-labelledby="how"
                  className="mt-9 border-t border-ink-200 pt-8"
                >
                  <h3 id="how" className={popupHeading}>
                    {t.detail.how}
                  </h3>
                  <ol className="mt-5 space-y-6">
                    {t.steps[plan].map((step, i) => (
                      <li key={step.title} className="flex gap-4">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-full font-semibold tabular-nums",
                            look.step,
                          )}
                        >
                          {digit(i + 1)}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-sans text-lg leading-snug font-semibold text-ink-900">
                            {step.title}
                          </h4>
                          <p className="mt-1.5 text-ink-700">{step.body}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              </ReadMoreDialog>
            </div>
          </section>
        </Reveal>

        <section className="relative isolate mt-16 overflow-hidden rounded-3xl bg-brand-950 px-6 py-10 text-center sm:mt-20 sm:px-10 sm:py-14">
          <BandGlow className="-z-10" />
          <h2 className="text-3xl text-white sm:text-4xl">{t.detail.ready}</h2>
          <p className="mt-2 text-brand-100">
            {plans[plan].name} · {price.main}
          </p>
          <Link
            href={joinHref}
            className={cn(joinButton, "mt-6")}
          >
            {own.apply}
            <ArrowRight aria-hidden="true" />
          </Link>
          <p className="mt-4 text-sm text-brand-100">
            {page.haveAccount}{" "}
            <Link
              href={`/${lang}/login`}
              className="inline-flex min-h-11 items-center font-semibold text-white hover:underline"
            >
              {page.login}
            </Link>
          </p>
        </section>

        <section aria-labelledby="others" className="mt-16 sm:mt-20">
          <h2 id="others" className="text-2xl text-brand-900">
            {t.detail.others}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {memberPlans
              .filter((option) => option !== plan)
              .map((option) => (
                <Link
                  key={option}
                  href={`/${lang}/membership/${option}`}
                  className="group flex items-center gap-4 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-ink-200 transition-ui hover:shadow-md hover:ring-brand-300 sm:gap-5 sm:p-5"
                >
                  <div className="w-32 shrink-0 sm:w-44">
                    <SampleCard
                      plan={option}
                      locale={lang}
                      copy={t.sample}
                      url={joinUrl(option)}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-xl leading-snug text-brand-900">
                      {plans[option].name}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-600">
                      {prices[option].main}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                      {t.seeDetails}
                      <ArrowRight
                        className="size-4 transition-ui group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      </Container>
    </main>
  );
}
