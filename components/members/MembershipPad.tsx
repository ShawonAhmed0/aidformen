import Image from "next/image";
import Link from "next/link";
import { Globe, Mail, MapPin, Phone } from "lucide-react";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { membershipCopy } from "@/lib/i18n/membership";
import { pick, type Locale } from "@/lib/i18n/config";
import type { SiteSettings } from "@/lib/types/content";
import { PadDate } from "./PadDate";

/**
 * The membership form as a sheet on the foundation's own letterhead pad: a
 * bound top edge, the letterhead, the form's title in a filled box, and the
 * next sheets showing underneath. It stands in for the site's nav bar, which
 * hides itself on this page, so the logo links home and the language switch
 * sits on the date line.
 */
export function MembershipPad({
  locale,
  settings,
  tagline,
  switchLabel,
  children,
}: {
  locale: Locale;
  settings: SiteSettings | null;
  tagline: string;
  switchLabel: string;
  children: React.ReactNode;
}) {
  const t = membershipCopy[locale];
  const address = pick(locale, settings?.address, settings?.address_en);
  const phone = settings?.contact_phone?.trim();
  const email = settings?.contact_email?.trim();
  const contactLink = "break-all transition-ui hover:text-brand-800 hover:underline";

  return (
    <div className="relative mx-auto max-w-7xl pb-3">
      {/* The sheets underneath. */}
      <div aria-hidden="true" className="absolute inset-x-3 bottom-0 h-12 rounded-b-lg border border-ink-300 bg-surface shadow-sm" />
      <div aria-hidden="true" className="absolute inset-x-1.5 bottom-1.5 h-12 rounded-b-lg border border-ink-300 bg-surface" />

      <div className="relative rounded-lg border border-ink-300 bg-surface shadow-md">
        {/* The bound edge, and the line a sheet tears along. */}
        <div aria-hidden="true" className="flex h-7 items-center rounded-t-[7px] bg-brand-800 px-4">
          <span className="w-full border-t-2 border-dashed border-brand-300" />
        </div>
        <div aria-hidden="true" className="mt-1.5 border-t border-dashed border-ink-300" />

        <header className="px-5 pt-6 sm:px-8 lg:px-10">
          <div className="grid items-center gap-5 text-center lg:grid-cols-[13rem_minmax(0,1fr)_13rem]">
            <Link
              href={`/${locale}`}
              aria-label={t.joinLayout.home}
              className="mx-auto block rounded-full transition-ui hover:opacity-85 lg:mx-0"
            >
              <Image src="/logo (1).png" alt="" width={128} height={128} priority className="size-24 object-contain sm:size-28 lg:size-32" />
            </Link>

            <div className="min-w-0">
              <p className="font-display text-3xl leading-tight font-bold text-balance text-brand-800 sm:text-4xl xl:text-5xl xl:leading-tight">
                {t.card.org}
              </p>
              <p className="mt-1 text-base font-semibold text-brand-700 sm:text-lg">{t.card.orgOther}</p>
              {tagline && <p className="mx-auto mt-1.5 max-w-xl text-sm text-balance text-ink-600">{tagline}</p>}
            </div>

            <address className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-ink-700 not-italic lg:flex-col lg:items-start">
              {address && (
                <span className="inline-flex items-start gap-2 text-start">
                  <MapPin className="mt-1 size-4 shrink-0 text-brand-700" aria-hidden="true" />
                  {/* Breaks between the parts only, never inside "Dhaka-1000". */}
                  <span>
                    {address.split(/(?<=,)\s+/).map((part) => (
                      <span key={part}>
                        <span className="whitespace-nowrap">{part}</span>{" "}
                      </span>
                    ))}
                  </span>
                </span>
              )}
              {phone && (
                <a href={`tel:${phone}`} className={`inline-flex items-center gap-2 ${contactLink}`}>
                  <Phone className="size-4 shrink-0 text-brand-700" aria-hidden="true" />
                  {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className={`inline-flex items-center gap-2 ${contactLink}`}>
                  <Mail className="size-4 shrink-0 text-brand-700" aria-hidden="true" />
                  {email}
                </a>
              )}
              <span className="inline-flex items-center gap-2">
                <Globe className="size-4 shrink-0 text-brand-700" aria-hidden="true" />
                aidformen.com
              </span>
            </address>
          </div>

          <div aria-hidden="true" className="mt-5 space-y-1">
            <div className="h-1 bg-brand-800" />
            <div className="h-px bg-brand-800" />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 text-sm text-ink-700">
            <LocaleSwitcher locale={locale} label={switchLabel} />
            <p>
              {t.joinLayout.date}: <PadDate locale={locale} />
            </p>
          </div>

          <div className="mt-5 text-center lg:-mt-9">
            <h1 className="inline-block rounded-md bg-brand-800 px-5 py-2 text-lg leading-snug text-balance text-white sm:px-8 sm:text-2xl">
              {t.join.title}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-ink-600">{t.join.subtitle}</p>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
