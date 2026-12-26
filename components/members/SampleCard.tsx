import Image from "next/image";
import { membershipCopy } from "@/lib/i18n/membership";
import type { SampleCopy } from "@/lib/i18n/membership-compare";
import { CARD_H as H, CARD_W as W, crown, goldFoot, qrDots, ribbon, rosetteRings, swoosh, waves } from "@/lib/members/card-art";
import type { MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

/**
 * A sample of the card each plan comes with, for /membership: a made-up member
 * on the real card's layout (drawIdCard, lib/members/id-card.ts), sharing its
 * shapes through card-art.ts. One SVG per card, so it scales without blurring
 * and the page needs no script; the QR is worked out here, on the server.
 * Decorative: the page says in words what each plan includes.
 */

/** Never issued: member_no_seq starts at 1, so a screenshot can't pass for a real card. */
const SAMPLE_ID = "AFM-2026-00000";

/** Engraved rosette, centred on cx, cy. `id` keeps its <defs> apart from the other cards'. */
function Rosette({ id, cx, cy, size, className }: { id: string; cx: number; cy: number; size: number; className: string }) {
  return (
    <svg x={cx - size / 2} y={cy - size / 2} width={size} height={size} viewBox="-100 -100 200 200" fill="none" className={className}>
      <defs>
        {rosetteRings.map((r, i) => (
          <path key={i} id={`${id}-ring-${i}`} d={r.path} />
        ))}
      </defs>
      <g stroke="currentColor" strokeWidth={0.35}>
        {rosetteRings.map((r, i) =>
          Array.from({ length: r.turns }, (_, k) => (
            <use key={`${i}-${k}`} href={`#${id}-ring-${i}`} transform={`rotate(${(r.step * k).toFixed(2)})`} />
          ))
        )}
      </g>
    </svg>
  );
}

/** The QR drawn as dots with rounded eyes. */
function Qr({ url, x, y, size, className }: { url: string; x: number; y: number; size: number; className: string }) {
  const { n, dots, eyes } = qrDots(url);
  return (
    <svg x={x} y={y} width={size} height={size} viewBox={`0 0 ${n} ${n}`} className={className}>
      <path d={dots} fill="currentColor" />
      {eyes.map(([ex, ey]) => (
        <g key={`${ex}-${ey}`}>
          <rect x={ex + 0.5} y={ey + 0.5} width={6} height={6} rx={1.8} fill="none" stroke="currentColor" />
          <rect x={ex + 2} y={ey + 2} width={3} height={3} rx={0.9} fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

/** A label above its value. */
function Field({
  x,
  y,
  label,
  value,
  labelClass,
  valueClass,
}: {
  x: number;
  y: number;
  label: string;
  value: string;
  labelClass: string;
  valueClass: string;
}) {
  return (
    <>
      <text x={x} y={y} fontSize={24} className={labelClass}>
        {label}
      </text>
      <text x={x} y={y + 40} fontSize={31} fontWeight={600} className={valueClass}>
        {value}
      </text>
    </>
  );
}

/**
 * The sample photo, with the word "sample" across its foot. The faces are
 * generated (Google Flow), nobody real. An SVG <image> skips next/image, so the
 * files are already cut to this slot's 4:5 and kept small.
 */
function Photo({
  id,
  plan,
  x,
  y,
  w,
  h,
  r,
  mark,
}: {
  id: string;
  plan: MemberPlan;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  mark: string;
}) {
  return (
    <>
      <clipPath id={`${id}-photo`}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${id}-photo)`}>
        <image href={`/membership/sample-${plan}.webp`} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
        <rect x={x} y={y + h - 36} width={w} height={36} className="fill-brand-950/75" />
        <text x={x + w / 2} y={y + h - 11} fontSize={19} fontWeight={700} textAnchor="middle" letterSpacing={2} className="fill-white">
          {mark}
        </text>
      </g>
    </>
  );
}

/** The kind of card, top right, as a ribbon with notched ends. */
function Ribbon({ label, fill, className }: { label: string; fill: string; className: string }) {
  return (
    <>
      <path d={ribbon} fill={fill} />
      <text x={832} y={93} fontSize={26} fontWeight={700} textAnchor="middle" className={className}>
        {label}
      </text>
    </>
  );
}

function FreeCard({ t, org }: { t: SampleCopy; org: { name: string; other: string; tagline: string } }) {
  const s = t.free;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
      <defs>
        <clipPath id="free-card">
          <rect width={W} height={H} rx={40} />
        </clipPath>
      </defs>
      <g clipPath="url(#free-card)">
        <rect width={W} height={H} className="fill-white" />
        <Rosette id="free" cx={880} cy={380} size={420} className="text-brand-100" />
        <path d="M48 166H964" strokeWidth={2} className="stroke-brand-100" />

        <circle cx={100} cy={84} r={56} className="fill-white" />
        <text x={176} y={86} fontSize={38} fontWeight={700} className="fill-brand-900 font-display">
          {org.name}
        </text>
        <text x={176} y={124} fontSize={22} className="fill-brand-700">
          {org.other}
        </text>
        <rect x={690} y={58} width={284} height={52} rx={26} className="fill-brand-700" />
        <text x={832} y={93} fontSize={25} fontWeight={700} textAnchor="middle" className="fill-white">
          {s.kind}
        </text>

        <rect x={46} y={190} width={226} height={282} rx={22} className="fill-brand-100" />
        <Photo id="free" plan="free" x={48} y={192} w={222} h={278} r={20} mark={t.mark} />

        <text x={306} y={252} fontSize={44} fontWeight={700} className="fill-ink-900 font-display">
          {s.name}
        </text>
        <circle cx={316} cy={290} r={7} className="fill-success" />
        <text x={332} y={300} fontSize={25} fontWeight={500} className="fill-brand-800">
          {s.status}
        </text>
        <Field x={306} y={392} label={t.labels.joined} value={s.joined} labelClass="fill-ink-500" valueClass="fill-ink-900" />
        <Field x={526} y={392} label={t.labels.district} value={s.district} labelClass="fill-ink-500" valueClass="fill-ink-900" />
        <Field x={716} y={392} label={t.labels.type} value={s.type} labelClass="fill-ink-500" valueClass="fill-ink-900" />

        <rect y={556} width={W} height={82} className="fill-brand-50" />
        <text x={W / 2} y={605} fontSize={23} fontWeight={600} textAnchor="middle" className="fill-brand-800">
          {s.footer}
        </text>
      </g>
    </svg>
  );
}

function GeneralCard({ t, org, url }: { t: SampleCopy; org: { name: string; other: string; tagline: string }; url: string }) {
  const s = t.general;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
      <defs>
        <clipPath id="general-card">
          <rect width={W} height={H} rx={40} />
        </clipPath>
        <linearGradient id="general-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="[stop-color:var(--color-brand-700)]" />
          <stop offset="0.5" className="[stop-color:var(--color-brand-900)]" />
          <stop offset="1" className="[stop-color:var(--color-brand-950)]" />
        </linearGradient>
        <linearGradient id="general-silver" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--color-ink-50)]" />
          <stop offset="0.5" className="[stop-color:var(--color-ink-300)]" />
          <stop offset="1" className="[stop-color:var(--color-ink-100)]" />
        </linearGradient>
        <linearGradient id="general-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className="[stop-color:var(--color-ink-200)] [stop-opacity:0]" />
          <stop offset="0.5" className="[stop-color:var(--color-ink-100)] [stop-opacity:0.9]" />
          <stop offset="1" className="[stop-color:var(--color-ink-200)] [stop-opacity:0]" />
        </linearGradient>
      </defs>
      <g clipPath="url(#general-card)">
        <rect width={W} height={H} fill="url(#general-bg)" />
        <g fill="none" strokeWidth={1.4} className="stroke-white/[0.07]">
          {waves.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <path d={swoosh.band} fill="none" strokeWidth={12} className="stroke-white/[0.06]" />
        <path d={swoosh.line} fill="none" strokeWidth={2.5} stroke="url(#general-line)" />

        <circle cx={100} cy={84} r={58} fill="url(#general-silver)" />
        <text x={176} y={86} fontSize={38} fontWeight={700} className="fill-white font-display">
          {org.name}
        </text>
        <text x={176} y={124} fontSize={22} className="fill-brand-200">
          {org.other}
        </text>
        <Ribbon label={s.kind} fill="url(#general-silver)" className="fill-brand-950" />

        <rect x={42} y={186} width={234} height={290} rx={24} fill="url(#general-silver)" />
        <Photo id="general" plan="general" x={48} y={192} w={222} h={278} r={19} mark={t.mark} />

        <text x={306} y={250} fontSize={44} fontWeight={700} className="fill-white font-display">
          {s.name}
        </text>
        <text x={306} y={308} fontSize={24} className="fill-brand-200">
          {t.labels.memberId}
        </text>
        <text x={306} y={348} fontSize={34} fontWeight={700} letterSpacing={1} className="fill-white font-mono">
          {SAMPLE_ID}
        </text>
        <Field x={306} y={428} label={t.labels.district} value={s.district} labelClass="fill-brand-200" valueClass="fill-white" />
        <Field x={628} y={428} label={t.labels.blood} value={s.blood} labelClass="fill-brand-200" valueClass="fill-white" />
        <Field x={430} y={428} label={t.labels.validUntil} value={s.validUntil} labelClass="fill-brand-200" valueClass="fill-white" />

        <rect x={792} y={192} width={182} height={182} rx={22} className="fill-white" />
        <Qr url={url} x={805} y={205} size={156} className="text-brand-950" />
        <text x={883} y={412} fontSize={22} textAnchor="middle" className="fill-brand-100">
          {t.labels.scan}
        </text>

        <rect y={556} width={W} height={82} className="fill-brand-950/60" />
        <path d="M0 556H1012" strokeWidth={2.5} stroke="url(#general-line)" />
        <text x={48} y={605} fontSize={22} fontWeight={600} letterSpacing={1} className="fill-brand-100">
          aidformen.com
        </text>
        <text x={964} y={605} fontSize={22} textAnchor="end" className="fill-brand-100">
          {org.tagline}
        </text>
      </g>
    </svg>
  );
}

function LifetimeCard({ t, org, url }: { t: SampleCopy; org: { name: string; other: string; tagline: string }; url: string }) {
  const s = t.lifetime;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
      <defs>
        <clipPath id="lifetime-card">
          <rect width={W} height={H} rx={40} />
        </clipPath>
        {/* Struck metal: light and shade bands across the card. */}
        <linearGradient id="lifetime-gold" x1="0" y1="0" x2="1" y2="0.7">
          <stop offset="0" className="[stop-color:var(--color-gold-400)]" />
          <stop offset="0.18" className="[stop-color:var(--color-gold-200)]" />
          <stop offset="0.4" className="[stop-color:var(--color-gold-500)]" />
          <stop offset="0.56" className="[stop-color:var(--color-gold-300)]" />
          <stop offset="0.74" className="[stop-color:var(--color-gold-100)]" />
          <stop offset="0.9" className="[stop-color:var(--color-gold-400)]" />
          <stop offset="1" className="[stop-color:var(--color-gold-600)]" />
        </linearGradient>
        <linearGradient id="lifetime-leaf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--color-gold-100)]" />
          <stop offset="0.5" className="[stop-color:var(--color-gold-300)]" />
          <stop offset="1" className="[stop-color:var(--color-gold-500)]" />
        </linearGradient>
        <linearGradient id="lifetime-navy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--color-brand-900)]" />
          <stop offset="1" className="[stop-color:var(--color-brand-950)]" />
        </linearGradient>
        <linearGradient id="lifetime-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className="[stop-color:var(--color-gold-50)] [stop-opacity:0]" />
          <stop offset="0.5" className="[stop-color:var(--color-gold-50)] [stop-opacity:0.6]" />
          <stop offset="1" className="[stop-color:var(--color-gold-50)] [stop-opacity:0]" />
        </linearGradient>
      </defs>
      <g clipPath="url(#lifetime-card)">
        <rect width={W} height={H} fill="url(#lifetime-gold)" />
        <Rosette id="lifetime" cx={700} cy={360} size={560} className="text-gold-700/25" />

        {/* Double engraved frame. */}
        <rect x={16} y={16} width={980} height={606} rx={28} fill="none" strokeWidth={2.5} className="stroke-gold-800/70" />
        <rect x={25} y={25} width={962} height={588} rx={21} fill="none" strokeWidth={1.5} className="stroke-gold-50/80" />

        {/* Navy crown with a point at the centre, edged in gold. */}
        <path d={crown.shape} fill="url(#lifetime-navy)" />
        <path d={crown.edge} fill="none" strokeWidth={3} stroke="url(#lifetime-leaf)" />
        <path d={crown.jewel} fill="url(#lifetime-leaf)" />

        <circle cx={104} cy={88} r={59} fill="url(#lifetime-leaf)" />
        <text x={180} y={90} fontSize={38} fontWeight={700} fill="url(#lifetime-leaf)" className="font-display">
          {org.name}
        </text>
        <text x={180} y={128} fontSize={22} className="fill-gold-200">
          {org.other}
        </text>
        <Ribbon label={s.kind} fill="url(#lifetime-leaf)" className="fill-brand-950" />

        <rect x={42} y={204} width={234} height={290} rx={24} fill="url(#lifetime-leaf)" />
        <rect x={42} y={204} width={234} height={290} rx={24} fill="none" strokeWidth={2} className="stroke-gold-800/60" />
        <rect x={48} y={210} width={222} height={278} rx={19} className="fill-gold-50" />
        <Photo id="lifetime" plan="lifetime" x={52} y={214} w={214} h={270} r={16} mark={t.mark} />

        <text x={306} y={262} fontSize={44} fontWeight={700} className="fill-brand-950 font-display">
          {s.name}
        </text>
        <text x={306} y={306} fontSize={26} fontWeight={700} className="fill-gold-800">
          {s.role}
        </text>
        <text x={306} y={352} fontSize={24} className="fill-gold-800">
          {t.labels.memberId}
        </text>
        <text x={306} y={392} fontSize={34} fontWeight={700} letterSpacing={1} className="fill-brand-950 font-mono">
          {SAMPLE_ID}
        </text>
        <Field x={306} y={446} label={t.labels.district} value={s.district} labelClass="fill-gold-800" valueClass="fill-brand-950" />
        <Field x={628} y={446} label={t.labels.blood} value={s.blood} labelClass="fill-gold-800" valueClass="fill-brand-950" />
        <Field x={430} y={446} label={t.labels.validUntil} value={s.validUntil} labelClass="fill-gold-800" valueClass="fill-brand-950" />

        <rect x={792} y={214} width={180} height={180} rx={20} strokeWidth={2.5} className="fill-gold-50 stroke-gold-700" />
        <Qr url={url} x={805} y={227} size={154} className="text-brand-950" />
        <text x={882} y={432} fontSize={22} fontWeight={600} textAnchor="middle" className="fill-brand-950">
          {t.labels.scan}
        </text>

        <path d={goldFoot.shape} fill="url(#lifetime-navy)" />
        <path d={`M25 ${goldFoot.top}H987`} strokeWidth={3} stroke="url(#lifetime-leaf)" />
        <text x={52} y={591} fontSize={22} fontWeight={600} letterSpacing={1} className="fill-gold-200">
          aidformen.com
        </text>
        <text x={960} y={591} fontSize={22} textAnchor="end" fill="url(#lifetime-leaf)">
          {org.tagline}
        </text>

        {/* Light passing over the metal; still, off the card, when motion is reduced. */}
        <g style={{ transform: "translateX(-520px)" }} className="motion-safe:animate-card-sheen">
          <rect x={0} y={-220} width={170} height={1100} transform="rotate(20)" fill="url(#lifetime-sheen)" />
        </g>
      </g>
    </svg>
  );
}

/** Where each card's logo sits, as share of the card, for the <Image> laid over the SVG. */
const logoBox: Record<MemberPlan, { cx: number; cy: number; r: number }> = {
  free: { cx: 100, cy: 84, r: 54 },
  general: { cx: 100, cy: 84, r: 52 },
  lifetime: { cx: 104, cy: 88, r: 53 },
};

export function SampleCard({
  plan,
  locale,
  copy,
  url,
  className,
}: {
  plan: MemberPlan;
  locale: "bn" | "en";
  copy: SampleCopy;
  /** What the QR opens. */
  url: string;
  className?: string;
}) {
  const card = membershipCopy[locale].card;
  const org = { name: card.org, other: card.orgOther, tagline: card.tagline };
  const logo = logoBox[plan];

  return (
    <div aria-hidden="true" className={cn("relative select-none drop-shadow-xl", className)}>
      {plan === "free" ? (
        <FreeCard t={copy} org={org} />
      ) : plan === "general" ? (
        <GeneralCard t={copy} org={org} url={url} />
      ) : (
        <LifetimeCard t={copy} org={org} url={url} />
      )}
      {/* The logo as an optimised image: the source PNG is 230 KB. */}
      <Image
        src="/logo (1).png"
        alt=""
        width={96}
        height={96}
        className="absolute aspect-square rounded-full"
        style={{
          left: `${((logo.cx - logo.r) / W) * 100}%`,
          top: `${((logo.cy - logo.r) / H) * 100}%`,
          width: `${((logo.r * 2) / W) * 100}%`,
        }}
      />
    </div>
  );
}
