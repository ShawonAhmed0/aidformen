import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { JoinForm } from "@/components/members/JoinForm";
import { Card } from "@/components/ui/card";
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
      <Container className="flex justify-center py-12 sm:py-16">
        <Card padded="lg" elevation="md" className="w-full max-w-lg">
          <div className="flex flex-col items-center text-center">
            <Image src="/logo (1).png" alt="" width={60} height={60} priority className="size-15 object-contain" />
            <h1 className="mt-4 text-3xl text-brand-800">{t.title}</h1>
            <p className="mt-2 text-sm text-ink-500">{t.subtitle}</p>
          </div>
          <div className="mt-8">
            {/* The chosen plan comes from ?plan=, read in the browser so the page stays static. */}
            <Suspense>
              <JoinForm locale={lang} settings={settings} />
            </Suspense>
          </div>
        </Card>
      </Container>
    </main>
  );
}
