import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BadgeCheck, CircleAlert, ShieldX, UserRound } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { getVerifiedCard } from "@/lib/content/members";
import { isOwnStorageUrl } from "@/lib/images/own-storage";
import { isLocale } from "@/lib/i18n/config";
import { formatDhakaDate, membershipCopy } from "@/lib/i18n/membership";
import { districtLabel, memberStanding } from "@/lib/types/members";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  // A card's page is for whoever scans it, never for search engines.
  return { title: membershipCopy[lang].verify.title, robots: { index: false, follow: false } };
}

/** What an ID card's QR opens: the printed card fields and whether they still hold. */
export default async function VerifyCardPage({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await params;
  if (!isLocale(lang)) notFound();
  // Rendered per scan: a prerendered page would keep saying "valid" after
  // the membership lapses or the card is reissued.
  await connection();

  const t = membershipCopy[lang].verify;
  const card = await getVerifiedCard(token);

  if (!card) {
    return (
      <main className="bg-surface-sunken py-12 sm:py-16">
        <Container className="max-w-md">
          <Card padded="lg" className="text-center">
            <ShieldX className="mx-auto size-12 text-danger" aria-hidden="true" />
            <h1 className="mt-4 text-2xl text-ink-900">{t.notFound}</h1>
            <p className="mt-2 text-sm text-ink-600">{t.notFoundHint}</p>
          </Card>
        </Container>
      </main>
    );
  }

  const standing = memberStanding(card);
  const valid = standing === "active" || standing === "lifetime";
  const name = lang === "en" ? card.full_name_en || card.full_name : card.full_name;
  const otherName = lang === "en" ? (card.full_name_en ? card.full_name : null) : card.full_name_en;
  const designation = lang === "en" ? card.designation_en || card.designation : card.designation;
  const district = districtLabel(card.district, lang);
  const statusLine =
    standing === "lifetime"
      ? t.lifetime
      : standing === "active" && card.expires_at
        ? t.validUntil(formatDhakaDate(card.expires_at, lang))
        : card.expires_at
          ? t.expiredOn(formatDhakaDate(card.expires_at, lang))
          : t.expired;

  return (
    <main className="bg-surface-sunken py-12 sm:py-16">
      <Container className="max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-2xl text-brand-900">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-600">{t.intro}</p>
        </div>

        <Card padded="none" className="overflow-hidden">
          <div
            role="status"
            className={cn(
              "flex items-center gap-3 px-5 py-4",
              valid ? "bg-success-soft text-success" : "bg-warning-soft text-warning"
            )}
          >
            {valid ? (
              <BadgeCheck className="size-7 shrink-0" aria-hidden="true" />
            ) : (
              <CircleAlert className="size-7 shrink-0" aria-hidden="true" />
            )}
            <div>
              <p className="text-lg font-semibold">
                {standing === "lifetime" ? t.lifetime : valid ? t.valid : t.expired}
              </p>
              {standing !== "lifetime" && <p className="text-sm">{statusLine}</p>}
            </div>
          </div>

          <div className="flex gap-4 p-5">
            <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-lg border border-ink-200 bg-surface-sunken">
              {card.photo_url ? (
                <Image
                  src={card.photo_url}
                  alt=""
                  fill
                  sizes="96px"
                  unoptimized={!isOwnStorageUrl(card.photo_url)}
                  className="object-cover"
                />
              ) : (
                <UserRound className="absolute inset-0 m-auto size-10 text-ink-300" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="font-display text-xl leading-snug text-ink-900">{name}</p>
              {otherName && <p className="text-sm text-ink-600">{otherName}</p>}
              {designation && <p className="text-sm font-medium text-brand-800">{designation}</p>}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-ink-100 px-5 py-4 text-sm">
            <div className="col-span-2">
              <dt className="text-ink-500">{membershipCopy[lang].card.memberId}</dt>
              <dd className="font-mono text-base font-semibold tracking-wide text-ink-900">{card.member_code}</dd>
            </div>
            {district && (
              <div>
                <dt className="text-ink-500">{membershipCopy[lang].card.district}</dt>
                <dd className="font-medium text-ink-900">{district}</dd>
              </div>
            )}
            {card.blood_group && (
              <div>
                <dt className="text-ink-500">{membershipCopy[lang].card.blood}</dt>
                <dd className="font-medium text-ink-900">{card.blood_group}</dd>
              </div>
            )}
          </dl>
        </Card>

        <p className="text-center text-xs text-ink-500">{t.note}</p>
      </Container>
    </main>
  );
}
