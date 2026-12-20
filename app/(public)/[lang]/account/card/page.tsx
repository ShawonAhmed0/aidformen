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
import { formatCardDate, membershipCopy } from "@/lib/i18n/membership";
import type { CardData } from "@/lib/members/id-card";
import { SITE_ORIGIN } from "@/lib/site";
import { districtLabel, hasIdCard, memberStanding, memberVerifyPath } from "@/lib/types/members";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: membershipCopy[lang].card.title, robots: { index: false, follow: false } };
}

// Locally the QR points at this dev server, so a phone on the same network
// can test it; deployed, at the production domain.
const QR_ORIGIN = process.env.NODE_ENV === "production" ? SITE_ORIGIN : null;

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

  const lifetime = member.plan === "lifetime";
  const otherLocale = lang === "bn" ? "en" : "bn";
  const name = lang === "en" ? member.full_name_en || member.full_name : member.full_name;
  const otherName = lang === "en" ? (member.full_name_en ? member.full_name : null) : member.full_name_en;
  const designation = lang === "en" ? member.designation_en || member.designation : member.designation;
  const verifyPath = memberVerifyPath(lang, member.verify_token);

  const data: CardData = {
    locale: lang,
    lifetime,
    name,
    otherName: otherName || null,
    designation: designation || null,
    memberCode: member.member_code!,
    district: districtLabel(member.district, lang),
    bloodGroup: member.blood_group,
    validUntil: !lifetime && member.expires_at ? formatCardDate(member.expires_at, lang) : null,
    photoUrl: member.photo_url,
    logoUrl: "/logo (1).png",
    verifyUrl: QR_ORIGIN ? `${QR_ORIGIN}${verifyPath}` : verifyPath,
    text: {
      org: t.card.org,
      orgOther: membershipCopy[otherLocale].card.org,
      tagline: t.card.tagline,
      kind: lifetime ? t.card.kind.lifetime : t.card.kind.general,
      memberId: t.card.memberId,
      designation: t.card.designation,
      district: t.card.district,
      blood: t.card.blood,
      validUntil: t.card.validUntil,
      lifetimeValid: t.card.lifetimeValid,
      scan: t.card.scan,
      backNote: t.card.backNote,
    },
  };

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
              labels={{
                frontLabel: t.card.frontLabel,
                backLabel: t.card.backLabel,
                downloadPdf: t.card.downloadPdf,
                downloadPng: t.card.downloadPng,
                print: t.card.print,
                preparing: t.card.preparing,
                failed: t.card.failed,
                printHint: t.card.printHint,
                alt: t.card.alt(name),
              }}
            />
          </div>
        </Card>
      </Container>
    </main>
  );
}
