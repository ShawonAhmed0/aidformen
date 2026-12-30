import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BellRing, ExternalLink, Lock, UserRound } from "lucide-react";

import { MemberAdminEditor } from "@/components/admin/MemberAdminEditor";
import { ReissueCardButton } from "@/components/admin/ReissueCardButton";
import { PaymentCard } from "@/components/admin/PaymentCard";
import { ChangeHistory, ContactHistory } from "@/components/admin/members/ledger/histories";
import { MemberContact } from "@/components/admin/members/ledger/MemberContact";
import { IdCardView } from "@/components/members/IdCardView";
import { Badge } from "@/components/ui/badge";
import { getMemberDetail, needsRenewal } from "@/lib/content/members";
import { getMemberLedger } from "@/lib/content/outreach";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { cardViewLabels, issuedCardData } from "@/lib/members/card-front";
import {
  districtLabel,
  hasIdCard,
  idDocumentLabels,
  isNewMember,
  memberStanding,
  memberTagLabels,
  memberTags,
  professionLabel,
  roleLabel,
  planLabels,
  standingLabels,
} from "@/lib/types/members";

const copy = {
  bn: {
    back: "সদস্য তালিকা",
    memberId: "সদস্য নম্বর",
    noId: "এখনো দেওয়া হয়নি",
    validUntil: "মেয়াদ",
    joined: "সদস্য হয়েছেন",
    registered: "নিবন্ধন",
    card: "পরিচয়পত্রের তথ্য",
    private: "গোপন তথ্য",
    nameEn: "ইংরেজি নাম",
    district: "জেলা",
    blood: "রক্তের গ্রুপ",
    designation: "পদবি",
    profession: "পেশা",
    roles: "যেভাবে যুক্ত হতে চান",
    tags: "ট্যাগ",
    newTag: "নতুন (৩০ দিনে)",
    phone: "মোবাইল",
    email: "ইমেইল",
    nid: "NID",
    address: "ঠিকানা",
    remarks: "মন্তব্য",
    idDocument: "পরিচয়ের প্রমাণ",
    openDocument: "খুলুন",
    noDocument: "দেওয়া হয়নি",
    payments: "পেমেন্ট",
    noPayments: "কোনো পেমেন্ট নেই।",
    renewalSoon: (d: string) => `মেয়াদ শেষ হবে ${d}। নবায়নের কথা মনে করিয়ে দিন।`,
    renewalLapsed: (d: string) => `মেয়াদ শেষ হয়েছে ${d}। নবায়নের জন্য যোগাযোগ করুন।`,
    contact: "যোগাযোগ",
    contactLog: "যোগাযোগের লগ",
    changes: "পরিবর্তনের লগ",
    changesHint: "সদস্যপদ, মেয়াদ, পদবি, কার্ড ও পেমেন্টের সিদ্ধান্ত কে কবে বদলেছেন। অ্যাডমিন প্যানেল থেকে এই লগ মোছা বা বদলানো যায় না।",
    cardTitle: "সদস্য পরিচয়পত্র",
    cardHint: "সদস্য নিজের অ্যাকাউন্টে এই কার্ডই পান। চাইলে এখান থেকে ডাউনলোড বা প্রিন্ট করে দিতে পারেন।",
    cardExpired: "মেয়াদ শেষ হওয়ায় পরিচয়পত্রটি এখন বন্ধ। নবায়ন অনুমোদন করলে আবার চালু হবে।",
    cardLost: "কার্ড হারিয়েছে? নতুন QR দিলে পুরোনো কার্ড আর যাচাই হবে না।",
  },
  en: {
    back: "Members",
    memberId: "Member ID",
    noId: "Not given yet",
    validUntil: "Valid until",
    joined: "Member since",
    registered: "Registered",
    card: "ID card details",
    private: "Private details",
    nameEn: "Name in English",
    district: "District",
    blood: "Blood group",
    designation: "Designation",
    profession: "Profession",
    roles: "Involvement",
    tags: "Tags",
    newTag: "New (last 30 days)",
    phone: "Mobile",
    email: "Email",
    nid: "NID",
    address: "Address",
    remarks: "Comments",
    idDocument: "Proof of identity",
    openDocument: "Open",
    noDocument: "Not given",
    payments: "Payments",
    noPayments: "No payments.",
    renewalSoon: (d: string) => `Membership ends on ${d}. Remind them to renew.`,
    renewalLapsed: (d: string) => `Membership ended on ${d}. Get in touch about renewing.`,
    contact: "Contact",
    contactLog: "Contact log",
    changes: "Change log",
    changesHint: "Who changed the membership, expiry, designation or card, or decided a payment, and when. It can't be edited or deleted from the admin panel.",
    cardTitle: "Membership ID card",
    cardHint: "The member has this same card in their own account. You can also download or print it for them here.",
    cardExpired: "The membership has ended, so the card is off. Approving a renewal turns it back on.",
    cardLost: "Lost card? A new QR stops the old card from verifying.",
  },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, locale] = await Promise.all([params, getAdminLocale()]);
  if (!UUID.test(id)) notFound();
  const [detail, ledger] = await Promise.all([
    getMemberDetail(id),
    // The page is worth showing without its logs; each says so when unread.
    getMemberLedger(id).catch(() => null),
  ]);
  if (!detail) notFound();

  const t = copy[locale];
  const { member, payments, idDocumentUrl } = detail;
  const standing = memberStanding(member);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(
      new Date(iso)
    );

  const renewal = member.expires_at && needsRenewal(member) ? member.expires_at : null;

  const card = hasIdCard(member) ? issuedCardData(member, locale) : null;

  const row = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words text-ink-900">{value || "—"}</dd>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/admin/members"
        className="-ms-2 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-600 transition-ui hover:text-brand-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t.back}
      </Link>

      <div className="flex items-start gap-4">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-ink-200 bg-surface-sunken">
          {member.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={member.photo_url} alt="" className="size-full object-cover" />
          ) : (
            <UserRound className="absolute inset-0 m-auto size-10 text-ink-300" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl tracking-tight text-ink-900">{member.full_name}</h1>
          <div className="flex flex-wrap gap-2">
            <Badge tone={standing === "expired" ? "warning" : standing === "free" ? "neutral" : "success"}>
              {planLabels[member.plan][locale]} · {standingLabels[standing][locale]}
            </Badge>
          </div>
          <p className="text-sm text-ink-600">
            {t.memberId}: <span className="font-semibold tabular-nums text-ink-900">{member.member_code ?? t.noId}</span>
            {member.expires_at && member.plan === "general" && ` · ${t.validUntil} ${date(member.expires_at)}`}
          </p>
          <p className="text-xs text-ink-500">
            {t.registered} {date(member.created_at)}
            {member.joined_at && ` · ${t.joined} ${date(member.joined_at)}`}
          </p>
        </div>
      </div>

      {renewal && (
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-warning-line bg-warning-soft p-4">
          <BellRing className="size-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm font-medium text-ink-900">
            {standing === "expired" ? t.renewalLapsed(date(renewal)) : t.renewalSoon(date(renewal))}
          </p>
        </section>
      )}

      <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
        <h2 className="mb-3 text-base font-semibold text-ink-900">{t.contact}</h2>
        <MemberContact
          member={{
            id: member.id,
            full_name: member.full_name,
            phone: member.phone,
            email: member.email,
            plan: member.plan,
            expires_at: member.expires_at,
            do_not_contact: Boolean(member.do_not_contact),
          }}
        />
        <h3 className="mt-5 mb-3 border-t border-ink-100 pt-4 font-sans text-sm font-semibold text-ink-900">{t.contactLog}</h3>
        <ContactHistory contacts={ledger?.contacts ?? null} locale={locale} />
      </section>

      {member.member_code && (
        // #card: where an approval and the payment history link to.
        <section id="card" className="scroll-mt-24 rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
          <h2 className="text-base font-semibold text-ink-900">{t.cardTitle}</h2>
          <p className="mt-1 text-sm text-ink-600">{card ? t.cardHint : t.cardExpired}</p>
          {card && (
            <div className="mt-5">
              <IdCardView
                data={card}
                fileName={`aidformen-card-${member.member_code}`}
                labels={cardViewLabels(card.name, locale)}
              />
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
            <p className="text-sm text-ink-600">{t.cardLost}</p>
            <ReissueCardButton memberId={member.id} />
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
          <h2 className="text-base font-semibold text-ink-900">{t.card}</h2>
          <dl className="mt-2 divide-y divide-ink-100">
            {row(t.nameEn, member.full_name_en)}
            {row(t.designation, [member.designation, member.designation_en].filter(Boolean).join(" / "))}
            {row(t.district, districtLabel(member.district, locale))}
            {row(t.blood, member.blood_group)}
          </dl>
        </section>
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <Lock className="size-4 text-brand-700" aria-hidden="true" />
            {t.private}
          </h2>
          <dl className="mt-2 divide-y divide-ink-100">
            {row(t.profession, professionLabel(member.profession, locale, member.profession_other))}
            {row(t.roles, (member.interests ?? []).map((id) => roleLabel(id, locale)).join(", "))}
            {row(
              t.tags,
              (isNewMember(member) || memberTags(member).length > 0) && (
                <span className="flex flex-wrap gap-1">
                  {isNewMember(member) && (
                    <Badge tone="brand" size="sm">
                      {t.newTag}
                    </Badge>
                  )}
                  {memberTags(member).map((tag) => (
                    <Badge key={tag} tone="neutral" size="sm">
                      {memberTagLabels[tag][locale]}
                    </Badge>
                  ))}
                </span>
              )
            )}
            {row(t.phone, <a href={`tel:${member.phone}`} className="tabular-nums text-brand-700 hover:underline">{member.phone}</a>)}
            {row(t.email, member.email && <a href={`mailto:${member.email}`} className="text-brand-700 hover:underline">{member.email}</a>)}
            {row(t.nid, member.nid && <span className="tabular-nums">{member.nid}</span>)}
            {row(t.address, member.address && <span className="whitespace-pre-line">{member.address}</span>)}
            {row(t.remarks, member.remarks && <span className="whitespace-pre-line">{member.remarks}</span>)}
            {row(
              t.idDocument,
              idDocumentUrl ? (
                <a
                  href={idDocumentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-brand-700 hover:underline"
                >
                  {member.id_document_type ? idDocumentLabels[member.id_document_type][locale] : t.idDocument}
                  <span aria-hidden="true">·</span>
                  {t.openDocument}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-ink-500">{t.noDocument}</span>
              )
            )}
          </dl>
        </section>
      </div>

      <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
        <MemberAdminEditor member={member} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg text-ink-900">{t.payments}</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-ink-500">{t.noPayments}</p>
        ) : (
          payments.map((payment) => <PaymentCard key={payment.id} payment={payment} locale={locale} />)
        )}
      </section>

      <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
        <h2 className="mb-1 text-base font-semibold text-ink-900">{t.changes}</h2>
        <p className="mb-3 text-sm text-ink-600">{t.changesHint}</p>
        <ChangeHistory changes={ledger?.changes ?? null} locale={locale} />
      </section>
    </div>
  );
}
