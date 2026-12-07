import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, UserRound } from "lucide-react";

import { MemberAdminEditor } from "@/components/admin/MemberAdminEditor";
import { PaymentCard } from "@/components/admin/PaymentCard";
import { Badge } from "@/components/ui/badge";
import { getMemberDetail } from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import {
  districtLabel,
  interestLabel,
  memberStanding,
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
    interests: "আগ্রহ",
    phone: "মোবাইল",
    email: "ইমেইল",
    nid: "NID",
    address: "ঠিকানা",
    payments: "পেমেন্ট",
    noPayments: "কোনো পেমেন্ট নেই।",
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
    interests: "Interests",
    phone: "Mobile",
    email: "Email",
    nid: "NID",
    address: "Address",
    payments: "Payments",
    noPayments: "No payments.",
  },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, locale] = await Promise.all([params, getAdminLocale()]);
  if (!UUID.test(id)) notFound();
  const detail = await getMemberDetail(id);
  if (!detail) notFound();

  const t = copy[locale];
  const { member, payments } = detail;
  const standing = memberStanding(member);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(
      new Date(iso)
    );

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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
          <h2 className="text-base font-semibold text-ink-900">{t.card}</h2>
          <dl className="mt-2 divide-y divide-ink-100">
            {row(t.nameEn, member.full_name_en)}
            {row(t.designation, [member.designation, member.designation_en].filter(Boolean).join(" / "))}
            {row(t.district, districtLabel(member.district, locale))}
            {row(t.blood, member.blood_group)}
            {row(t.interests, (member.interests ?? []).map((i) => interestLabel(i, locale)).join(", "))}
          </dl>
        </section>
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <Lock className="size-4 text-brand-700" aria-hidden="true" />
            {t.private}
          </h2>
          <dl className="mt-2 divide-y divide-ink-100">
            {row(t.phone, <a href={`tel:${member.phone}`} className="tabular-nums text-brand-700 hover:underline">{member.phone}</a>)}
            {row(t.email, member.email && <a href={`mailto:${member.email}`} className="text-brand-700 hover:underline">{member.email}</a>)}
            {row(t.nid, member.nid && <span className="tabular-nums">{member.nid}</span>)}
            {row(t.address, member.address && <span className="whitespace-pre-line">{member.address}</span>)}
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
    </div>
  );
}
