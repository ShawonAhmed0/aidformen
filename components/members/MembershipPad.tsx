import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { membershipCopy } from "@/lib/i18n/membership";
import { membershipCompare } from "@/lib/i18n/membership-compare";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { AccountLink } from "./AccountLink";
import { BandGlow } from "./BandGlow";
import { JoinLocaleSwitcher } from "./JoinLocaleSwitcher";

/**
 * The membership form as the top sheet of a pad, lying over a navy band.
 * The site's nav bar hides itself on this page, so the small logo is the way
 * home and the language switch sits beside the title, with a way to what each
 * membership includes (/membership/free).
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
    <div className="relative isolate">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-64 overflow-hidden bg-brand-950 sm:h-80">
        <BandGlow />
      </div>

      <Container className="max-w-5xl px-3 pb-8 sm:px-6 sm:pb-14 lg:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3 px-1 py-4 sm:gap-x-5 sm:pt-9 sm:pb-8">
          <Link href={`/${locale}`} aria-label={t.joinLayout.home} className="shrink-0 rounded-full transition-ui hover:opacity-85">
            <Image
              src="/logo (1).png"
              alt=""
              width={72}
              height={72}
              priority
              className="size-12 rounded-full object-contain ring-2 ring-white/20 sm:size-18"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl leading-snug text-white sm:text-4xl">{t.join.title}</h1>
            <p className="mt-1 hidden text-sm text-brand-100 sm:block">{t.join.subtitle}</p>
          </div>
          {/* A row of its own under the title: beside it, with the login too, it squeezed the English title onto three lines. */}
          <div className="order-last flex basis-full gap-2 sm:pl-23">
            <Link
              href={`/${locale}/membership/free`}
              className={cn(buttonVariants({ variant: "outlineOnDark" }), "min-w-0 shrink bg-brand-950 px-4 text-sm leading-tight whitespace-normal max-sm:flex-1")}
            >
              {t.joinLayout.compare}
              <ArrowRight aria-hidden="true" />
            </Link>
            <AccountLink locale={locale} login={membershipCompare[locale].login} account={membershipCompare[locale].myAccount} />
          </div>
          {/* The address is read in the browser, so the page stays static. */}
          <Suspense fallback={<LocaleSwitcher locale={locale} label={switchLabel} className="shrink-0 self-center" />}>
            <JoinLocaleSwitcher locale={locale} label={switchLabel} className="shrink-0 self-center" />
          </Suspense>
        </div>

        <div className="relative pb-3">
          {/* The sheets underneath. */}
          <div aria-hidden="true" className="absolute inset-x-4 bottom-0 h-16 rounded-b-2xl border border-ink-200 bg-surface shadow-sm" />
          <div aria-hidden="true" className="absolute inset-x-2 bottom-1.5 h-16 rounded-b-2xl border border-ink-200 bg-surface" />
          <div className="relative overflow-hidden rounded-2xl bg-surface shadow-xl ring-1 ring-ink-200">{children}</div>
        </div>
      </Container>
    </div>
  );
}
