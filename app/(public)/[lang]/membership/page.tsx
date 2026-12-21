import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { AccountLink } from "@/components/members/AccountLink";
import { BandGlow } from "@/components/members/BandGlow";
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
import { memberPlans } from "@/lib/types/members";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = membershipCompare[lang];
  return pageMetadata({ lang, path: (locale) => `/${locale}/membership`, title: t.title, description: t.intro });
}

/**
 * What each membership includes, opened from the button above the join form:
 * the three side by side, each with a way to its own page (/membership/<plan>)
 * where it is explained in full. Static: the fees are a cached public read.
 */
export default async function MembershipPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const settings = await getMembershipSettings();
  const t = membershipCompare[lang];
  const { plans, page } = membershipCopy[lang];
  // The sample cards' QR opens the join form, so a scan of one lands somewhere real.
  const joinUrl = `${SITE_ORIGIN}/${lang}/join`;
  const price = planPrices(settings, lang);

  return (
    <main className="relative isolate bg-surface-sunken">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-112 overflow-hidden bg-brand-950 sm:h-128 lg:h-120">
        <BandGlow />
      </div>

      <Container className="max-w-7xl px-3 pb-12 sm:px-6 sm:pb-20 lg:px-8">
        <div className="flex justify-end pt-4 sm:pt-6">
          <AccountLink locale={lang} login={t.login} account={t.myAccount} />
        </div>
        <header className="px-1 pt-2 pb-8 text-center sm:pt-4 sm:pb-12">
          <h1 className="text-3xl leading-snug text-white sm:text-5xl">{t.title}</h1>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">{t.intro}</p>
          <p className="mt-1 text-sm text-brand-200">{t.sampleNote}</p>
        </header>

        {/* From lg the three share one set of rows (subgrid), so each answer lines up with the one beside it.
            Not sooner: narrower, the cards would be too small to read. */}
        <div className="grid gap-x-4 gap-y-10 lg:grid-cols-3 lg:grid-rows-[repeat(10,auto)] lg:gap-y-0 xl:gap-x-6">
          {memberPlans.map((plan) => {
            const own = t.plans[plan];
            return (
              <article key={plan} className="mx-auto w-full max-w-xl lg:row-span-10 lg:grid lg:max-w-none lg:grid-rows-subgrid">
                {/* Stands out of the panel's top edge, onto the band. The panel's padding is the overlap
                    plus a gap; not in %, which the subgrid's row sizing would leave out. */}
                <div className="relative z-10 -mb-20 px-4 lg:px-3">
                  <SampleCard plan={plan} locale={lang} copy={t.sample} url={joinUrl} />
                </div>

                <div className="rounded-2xl bg-surface px-5 pt-26 pb-5 shadow-lg ring-1 ring-ink-200 lg:row-span-9 lg:grid lg:grid-rows-subgrid lg:px-6 lg:pb-6">
                  <div>
                    <h2 className="text-2xl leading-snug text-brand-900">{plans[plan].name}</h2>
                    <p className="mt-0.5 text-sm font-medium text-ink-600">{own.title}</p>
                  </div>
                  <p className="pt-3 text-sm text-ink-700">{own.forWhom}</p>
                  <p className="pt-4 pb-4">
                    <span className="block font-display text-3xl leading-tight text-brand-900">{price[plan].main}</span>
                    <span className="mt-1 block text-sm text-ink-600">{price[plan].note}</span>
                  </p>
                  <dl className="lg:row-span-5 lg:grid lg:grid-rows-subgrid">
                    {t.rows.map((row) => (
                      <div key={row.label} className="border-t border-ink-200 py-3">
                        <dt className="text-xs text-ink-600">{row.label}</dt>
                        <dd className="mt-0.5 font-medium text-ink-900">{row[plan]}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link
                    href={`/${lang}/membership/${plan}`}
                    aria-label={`${t.seeDetails}: ${plans[plan].name}`}
                    className={cn(
                      buttonVariants({ variant: plan === "general" ? "primary" : "outline" }),
                      "mt-3 h-auto min-h-12 w-full self-end px-3 py-2 text-center whitespace-normal"
                    )}
                  >
                    {t.seeDetails}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-ink-600">
          {page.haveAccount}{" "}
          <Link
            href={`/${lang}/login`}
            className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline"
          >
            {page.login}
          </Link>
        </p>
      </Container>
    </main>
  );
}
