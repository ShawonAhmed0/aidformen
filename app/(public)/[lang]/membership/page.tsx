import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CardArt } from "@/components/members/CardArt";
import { Guilloche } from "@/components/members/Guilloche";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getMembershipSettings } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import { membershipCompare } from "@/lib/i18n/membership-compare";
import { memberPlans, type MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = membershipCompare[lang];
  return { title: t.title, description: t.intro };
}

/**
 * What each membership includes, opened from the button above the join form.
 * Static: the fees are a cached public read.
 */
export default async function MembershipPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const settings = await getMembershipSettings();
  const t = membershipCompare[lang];
  const { plans, page } = membershipCopy[lang];
  const taka = (n: number) => formatTaka(n, lang);

  const price: Record<MemberPlan, { main: string; note: string }> = {
    free: { main: plans.free.price, note: t.freeNote },
    general: {
      main: plans.monthly(taka(settings.monthly_fee)),
      note: `${plans.yearly(taka(settings.yearly_fee))} · ${plans.admission(taka(settings.admission_fee))}`,
    },
    lifetime: { main: plans.lifetime.price, note: t.lifetimeNote },
  };

  return (
    <main className="relative isolate bg-surface-sunken">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-112 overflow-hidden bg-brand-950 md:h-104">
        <Guilloche className="absolute -top-24 -right-40 size-120 max-w-none opacity-25 md:-top-56 md:right-[calc(50%-30rem)] md:size-240" />
      </div>

      <Container className="max-w-6xl px-3 pb-12 sm:px-6 sm:pb-20 lg:px-8">
        <header className="px-1 pt-8 pb-8 text-center sm:pt-14 sm:pb-12">
          <h1 className="text-3xl leading-snug text-white sm:text-5xl">{t.title}</h1>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">{t.intro}</p>
        </header>

        {/* From md the three share one set of rows (subgrid), so each answer lines up with the one beside it. */}
        <div className="grid gap-x-4 gap-y-10 md:grid-cols-3 md:grid-rows-[repeat(10,auto)] md:gap-y-0 lg:gap-x-6">
          {memberPlans.map((plan) => {
            const own = t.plans[plan];
            return (
              <article key={plan} className="md:row-span-10 md:grid md:grid-rows-subgrid">
                {/* Stands out of the panel's top edge, onto the band. */}
                <div className="relative z-10 -mb-20 px-6 md:-mb-12 md:px-5 lg:-mb-16 lg:px-7">
                  {plan === "free" ? (
                    <div
                      aria-hidden="true"
                      className="mx-auto flex h-28 w-full max-w-80 items-center md:aspect-[1012/638] md:h-auto justify-center rounded-xl border-2 border-dashed border-ink-300 bg-surface text-sm text-ink-600"
                    >
                      {t.noCard}
                    </div>
                  ) : (
                    <CardArt locale={lang} lifetime={plan === "lifetime"} className="mx-auto max-w-80" />
                  )}
                </div>

                <div className="rounded-2xl bg-surface px-5 pt-24 pb-5 shadow-lg ring-1 ring-ink-200 md:row-span-9 md:grid md:grid-rows-subgrid md:px-4 md:pt-16 lg:px-6 lg:pt-22 lg:pb-6">
                  <div>
                    <h2 className="text-2xl leading-snug text-brand-900">{plans[plan].name}</h2>
                    <p className="mt-0.5 text-sm font-medium text-ink-600">{own.title}</p>
                  </div>
                  <p className="pt-3 text-sm text-ink-700">{own.forWhom}</p>
                  <p className="pt-4 pb-4">
                    <span className="block font-display text-3xl leading-tight text-brand-900">{price[plan].main}</span>
                    <span className="mt-1 block text-sm text-ink-600">{price[plan].note}</span>
                  </p>
                  <dl className="md:row-span-5 md:grid md:grid-rows-subgrid">
                    {t.rows.map((row) => (
                      <div key={row.label} className="border-t border-ink-200 py-3">
                        <dt className="text-xs text-ink-600">{row.label}</dt>
                        <dd className="mt-0.5 font-medium text-ink-900">{row[plan]}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link
                    href={`/${lang}/join?plan=${plan}`}
                    className={cn(
                      buttonVariants({ variant: plan === "general" ? "accent" : "outline" }),
                      "mt-3 h-auto min-h-12 w-full self-end px-3 py-2 text-center whitespace-normal"
                    )}
                  >
                    {own.apply}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <h2 className="mt-14 px-1 text-3xl text-brand-900 sm:mt-20">{t.detailsTitle}</h2>
        {/* No overflow-hidden here: it would become what the sticky headings stick to. */}
        <div className="mt-5 rounded-2xl bg-surface shadow-lg ring-1 ring-ink-200">
          {memberPlans.map((plan) => {
            const own = t.plans[plan];
            return (
              <section
                key={plan}
                aria-labelledby={`details-${plan}`}
                className="border-ink-200 px-5 py-8 not-first:border-t sm:px-8 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-12 lg:px-10 lg:py-12"
              >
                <div className="mb-6 lg:mb-0">
                  <div className="lg:sticky lg:top-28">
                    <h3 id={`details-${plan}`} className="text-2xl leading-snug text-brand-900">
                      {own.title}
                    </h3>
                    <p className="mt-1 text-sm text-ink-600">{plans[plan].name}</p>
                    <Link
                      href={`/${lang}/join?plan=${plan}`}
                      className={cn(
                        buttonVariants({ variant: "outline" }),
                        "mt-4 hidden h-auto min-h-12 px-4 py-2 text-center text-sm whitespace-normal lg:inline-flex"
                      )}
                    >
                      {own.apply}
                    </Link>
                  </div>
                </div>
                <dl className="space-y-5">
                  {own.details.map((item) => (
                    <div key={item.title}>
                      <dt className="font-semibold text-ink-900">{item.title}</dt>
                      <dd className="mt-1 max-w-prose text-ink-700">{item.body}</dd>
                    </div>
                  ))}
                </dl>
                {/* Below lg it follows the text it belongs to. */}
                <Link
                  href={`/${lang}/join?plan=${plan}`}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "mt-6 h-auto min-h-12 w-full px-4 py-2 text-center whitespace-normal sm:w-auto lg:hidden"
                  )}
                >
                  {own.apply}
                </Link>
              </section>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm text-ink-600">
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
