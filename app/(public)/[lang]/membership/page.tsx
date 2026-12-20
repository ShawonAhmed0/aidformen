import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Minus, ShieldCheck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { getMembershipSettings } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import { memberPlans } from "@/lib/types/members";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = membershipCopy[lang].page;
  return { title: t.eyebrow, description: t.intro };
}

/** Plans and fees. Static: the fees are a cached public read. */
export default async function MembershipPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const settings = await getMembershipSettings();
  const t = membershipCopy[lang];
  const taka = (n: number) => formatTaka(n, lang);
  const number = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en-IN");

  const prices = {
    free: <span className="font-display text-3xl text-brand-900">{t.plans.free.price}</span>,
    general: (
      <>
        <span className="font-display text-3xl text-brand-900">{t.plans.monthly(taka(settings.monthly_fee))}</span>
        <span className="mt-1 block text-sm text-ink-600">
          {t.plans.yearly(taka(settings.yearly_fee))} · {t.plans.admission(taka(settings.admission_fee))}
        </span>
      </>
    ),
    lifetime: <span className="font-display text-3xl text-brand-900">{t.plans.lifetime.price}</span>,
  };

  return (
    <main>
      <Section tone="sunken">
        <SectionHeading as="h1" eyebrow={t.page.eyebrow} title={t.page.title} description={t.page.intro} />

        <div className="grid gap-5 md:grid-cols-3">
          {memberPlans.map((plan) => {
            const featured = plan === "general";
            return (
              <Card
                key={plan}
                padded="lg"
                elevation={featured ? "md" : "xs"}
                className={cn("flex flex-col", featured && "border-brand-700 ring-1 ring-brand-700")}
              >
                <h2 className="text-xl text-ink-900">{t.plans[plan].name}</h2>
                <div className="mt-3">{prices[plan]}</div>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {t.plans[plan].points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-ink-700">
                      <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                  {plan === "free" && (
                    <li className="flex items-start gap-2 text-sm text-ink-500">
                      <Minus className="mt-1 size-4 shrink-0" aria-hidden="true" />
                      {t.plans.free.without}
                    </li>
                  )}
                </ul>
                <Link
                  href={`/${lang}/join?plan=${plan}`}
                  className={cn(
                    buttonVariants({ variant: featured ? "primary" : "outline", size: "md" }),
                    "mt-6 w-full"
                  )}
                >
                  {t.plans.choose}
                </Link>
              </Card>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm text-ink-600">
          {t.page.haveAccount}{" "}
          <Link href={`/${lang}/login`} className="font-semibold text-brand-700 hover:underline">
            {t.page.login}
          </Link>
        </p>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl text-brand-800">{t.page.howTitle}</h2>
            <ol className="mt-6 space-y-4">
              {t.page.steps.map((step, index) => (
                <li key={step} className="flex items-start gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-800 text-sm font-semibold text-white">
                    {number(index + 1)}
                  </span>
                  <span className="pt-1 text-ink-700">{step}</span>
                </li>
              ))}
            </ol>
            <Link href={`/${lang}/join`} className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
              {t.page.join}
            </Link>
          </div>
          <Card tone="sunken" padded="lg" elevation="flat" className="self-start">
            <h2 className="flex items-center gap-2 text-xl text-ink-900">
              <ShieldCheck className="size-5 text-brand-700" aria-hidden="true" />
              {t.page.privacyTitle}
            </h2>
            <p className="mt-3 text-ink-700">{t.page.privacyBody}</p>
          </Card>
        </div>
      </Section>
    </main>
  );
}
