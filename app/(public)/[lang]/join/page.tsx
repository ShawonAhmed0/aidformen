import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { JoinForm } from "@/components/members/JoinForm";
import { MembershipPad } from "@/components/members/MembershipPad";
import { Container } from "@/components/ui/container";
import { getMembershipSettings } from "@/lib/content/members";
import { getSiteSettings } from "@/lib/content/queries";
import { isLocale, pickBrand } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { membershipCopy } from "@/lib/i18n/membership";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: membershipCopy[lang].join.title, robots: { index: false } };
}

export default async function JoinPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [settings, site, t] = await Promise.all([getMembershipSettings(), getSiteSettings(), getDictionary(lang)]);

  return (
    <main className="bg-surface-sunken">
      <Container width="wide" className="px-3 py-6 sm:px-6 sm:py-10">
        <MembershipPad
          locale={lang}
          settings={site}
          tagline={pickBrand(lang, site?.tagline, site?.tagline_en, {
            bn: t.meta.description,
            en: t.meta.description,
          })}
          switchLabel={t.nav.switchLanguage}
        >
          {/* The chosen plan comes from ?plan=, read in the browser so the page stays static. */}
          <Suspense fallback={<div className="min-h-dvh" />}>
            <JoinForm locale={lang} settings={settings} />
          </Suspense>
        </MembershipPad>
      </Container>
    </main>
  );
}
