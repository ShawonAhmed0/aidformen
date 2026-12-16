import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { JoinForm } from "@/components/members/JoinForm";
import { Container } from "@/components/ui/container";
import { getMembershipSettings } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { membershipCopy } from "@/lib/i18n/membership";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: membershipCopy[lang].join.title, robots: { index: false } };
}

export default async function JoinPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const settings = await getMembershipSettings();
  const t = membershipCopy[lang].join;

  return (
    <main className="bg-surface-sunken">
      <Container className="py-10 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <header className="flex items-center gap-4">
            <Image src="/logo (1).png" alt="" width={60} height={60} priority className="size-14 shrink-0 object-contain sm:size-15" />
            <div className="min-w-0">
              <h1 className="text-2xl text-brand-800 sm:text-3xl">{t.title}</h1>
              <p className="mt-1 text-sm text-ink-500">{t.subtitle}</p>
            </div>
          </header>
          <div className="mt-8">
            {/* The chosen plan comes from ?plan=, read in the browser so the page stays static. */}
            <Suspense>
              <JoinForm locale={lang} settings={settings} />
            </Suspense>
          </div>
        </div>
      </Container>
    </main>
  );
}
