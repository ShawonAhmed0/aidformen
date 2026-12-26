import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { IdCardView } from "@/components/members/IdCardView";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { getMyMembership } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { membershipCopy } from "@/lib/i18n/membership";
import { cardViewLabels, issuedCardData } from "@/lib/members/card-front";
import { hasIdCard, memberStanding } from "@/lib/types/members";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: membershipCopy[lang].card.title, robots: { index: false, follow: false } };
}

/** The member's own ID card, drawn in their browser from their row. */
export default async function MemberCardPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const mine = await getMyMembership();
  if (!mine) redirect(`/${lang}/login`);
  const t = membershipCopy[lang];
  const member = mine.member;

  const back = (
    <Link href={`/${lang}/account`} className={buttonVariants({ variant: "ghost", className: "-ml-3" })}>
      <ArrowLeft aria-hidden="true" />
      {t.card.backToAccount}
    </Link>
  );

  if (!member || !hasIdCard(member)) {
    const expired = member && memberStanding(member) === "expired";
    return (
      <main className="bg-surface-sunken py-10 sm:py-14">
        <Container className="max-w-3xl space-y-4">
          {back}
          <Card padded="lg">
            <h1 className="text-2xl text-ink-900">{t.card.title}</h1>
            <p className="mt-2 text-sm text-ink-600">{expired ? t.card.expired : t.card.notEligible}</p>
          </Card>
        </Container>
      </main>
    );
  }

  const data = issuedCardData(member, lang);

  return (
    <main className="bg-surface-sunken py-10 sm:py-14">
      <Container className="max-w-4xl space-y-4">
        {back}
        <Card padded="lg">
          <h1 className="text-2xl text-ink-900">{t.card.title}</h1>
          <p className="mt-1 text-sm text-ink-600">{t.card.openHint}</p>
          <div className="mt-6">
            <IdCardView
              data={data}
              fileName={`aidformen-card-${member.member_code}`}
              labels={cardViewLabels(data.name, lang)}
            />
          </div>
        </Card>
      </Container>
    </main>
  );
}
