import { formatCardDate, membershipCopy } from "@/lib/i18n/membership";
import { SITE_ORIGIN } from "@/lib/site";
import { districtLabel, memberVerifyPath, type MemberRow } from "@/lib/types/members";
import type { CardData } from "./id-card";

const dhakaYear = () => new Intl.DateTimeFormat("en", { timeZone: "Asia/Dhaka", year: "numeric" }).format(new Date());

type CardHolder = Pick<
  MemberRow,
  | "full_name"
  | "full_name_en"
  | "designation"
  | "designation_en"
  | "member_code"
  | "district"
  | "blood_group"
  | "photo_url"
>;

/**
 * What the front of a member's card says, with blanks where an approval fills
 * in. For showing only: the printable card, with its QR, is issuedCardData.
 */
export function cardFrontData(
  member: CardHolder,
  {
    locale,
    lifetime,
    validUntil = "—",
    stamp,
  }: {
    locale: "bn" | "en";
    lifetime: boolean;
    /** Already formatted; left out until there is one. */
    validUntil?: string;
    stamp?: string;
  }
): CardData {
  const t = membershipCopy[locale].card;
  const other = locale === "bn" ? "en" : "bn";
  const english = locale === "en";
  return {
    locale,
    lifetime,
    name: english ? member.full_name_en || member.full_name : member.full_name,
    otherName: (english ? (member.full_name_en ? member.full_name : null) : member.full_name_en) || null,
    designation: (english ? member.designation_en || member.designation : member.designation) || null,
    // A renewal keeps its number; a first approval takes the next one.
    memberCode: member.member_code ?? `AFM-${dhakaYear()}-•••••`,
    district: districtLabel(member.district, locale),
    bloodGroup: member.blood_group,
    validUntil: lifetime ? null : validUntil,
    photoUrl: member.photo_url,
    logoUrl: "/logo (1).png",
    // The member's verify token isn't read here, so the QR tile stays blank.
    verifyUrl: null,
    stamp,
    text: {
      org: t.org,
      orgOther: membershipCopy[other].card.org,
      tagline: t.tagline,
      kind: lifetime ? t.kind.lifetime : t.kind.general,
      memberId: t.memberId,
      designation: t.designation,
      district: t.district,
      blood: t.blood,
      validUntil: t.validUntil,
      lifetimeValid: t.lifetimeValid,
      scan: t.scan,
      backNote: t.backNote,
    },
  };
}

// Locally the QR points at this dev server, so a phone on the same network
// can test it; deployed, at the production domain.
const QR_ORIGIN = process.env.NODE_ENV === "production" ? SITE_ORIGIN : "";

/**
 * The issued card, QR included, for a member who has one (hasIdCard). The
 * member's own page and the admin's both draw this, so they show one card.
 */
export function issuedCardData(member: MemberRow, locale: "bn" | "en"): CardData {
  return {
    ...cardFrontData(member, {
      locale,
      lifetime: member.plan === "lifetime",
      validUntil: member.expires_at ? formatCardDate(member.expires_at, locale) : undefined,
    }),
    verifyUrl: `${QR_ORIGIN}${memberVerifyPath(locale, member.verify_token)}`,
  };
}

/** The words around the drawn card (IdCardView), the same wherever it is shown. */
export function cardViewLabels(name: string, locale: "bn" | "en") {
  const t = membershipCopy[locale].card;
  return {
    frontLabel: t.frontLabel,
    backLabel: t.backLabel,
    downloadPdf: t.downloadPdf,
    downloadPng: t.downloadPng,
    print: t.print,
    preparing: t.preparing,
    failed: t.failed,
    printHint: t.printHint,
    alt: t.alt(name),
  };
}
