import Image from "next/image";
import Link from "next/link";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { membershipCopy } from "@/lib/i18n/membership";
import type { Locale } from "@/lib/i18n/config";

/**
 * The membership form as a sheet on a pad: a bound top edge, the form's title,
 * and the next sheets showing underneath. The site's nav bar hides itself on
 * this page, so the small logo is the way home and the language switch sits
 * beside the title; nothing else stands between a visitor and the first field.
 */
export function MembershipPad({
  locale,
  switchLabel,
  children,
}: {
  locale: Locale;
  switchLabel: string;
  children: React.ReactNode;
}) {
  const t = membershipCopy[locale];

  return (
    <div className="relative mx-auto max-w-3xl pb-3">
      {/* The sheets underneath. */}
      <div aria-hidden="true" className="absolute inset-x-3 bottom-0 h-12 rounded-b-lg border border-ink-300 bg-surface shadow-sm" />
      <div aria-hidden="true" className="absolute inset-x-1.5 bottom-1.5 h-12 rounded-b-lg border border-ink-300 bg-surface" />

      <div className="relative rounded-lg border border-ink-300 bg-surface shadow-md">
        {/* The bound edge. */}
        <div aria-hidden="true" className="flex h-5 items-center rounded-t-[7px] bg-brand-800 px-4">
          <span className="w-full border-t-2 border-dashed border-brand-300" />
        </div>

        <div className="flex items-center gap-3 px-4 pt-4 sm:px-7">
          <Link href={`/${locale}`} aria-label={t.joinLayout.home} className="shrink-0 rounded-full transition-ui hover:opacity-85">
            <Image src="/logo (1).png" alt="" width={48} height={48} priority className="size-11 object-contain sm:size-12" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg leading-snug text-brand-900 sm:text-2xl">{t.join.title}</h1>
            <p className="hidden text-xs text-ink-600 sm:block">{t.join.subtitle}</p>
          </div>
          <LocaleSwitcher locale={locale} label={switchLabel} className="shrink-0" />
        </div>

        {children}
      </div>
    </div>
  );
}
