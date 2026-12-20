import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { JoinForm } from "@/components/members/JoinForm";
import { MembershipPad } from "@/components/members/MembershipPad";
import { Container } from "@/components/ui/container";
import { getMembershipSettings } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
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

  const [settings, t] = await Promise.all([getMembershipSettings(), getDictionary(lang)]);

  return (
    <main className="bg-surface-sunken">
      <Container width="wide" className="px-3 py-4 sm:px-6 sm:py-8">
        <MembershipPad locale={lang} switchLabel={t.nav.switchLanguage}>
          {/* The chosen plan comes from ?plan=, read in the browser so the page stays static. */}
          <Suspense fallback={<div className="min-h-dvh" />}>
            <JoinForm locale={lang} settings={settings} />
          </Suspense>
        </MembershipPad>
      </Container>
    </main>
  );
}
