"use client";

import { useSearchParams } from "next/navigation";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import type { Locale } from "@/lib/i18n/config";

/**
 * The language switch on the join form, keeping ?plan=. The address is the only
 * place the chosen plan lives, so without it a general applicant who switched
 * language would be handed the primary member's form.
 */
export function JoinLocaleSwitcher(props: { locale: Locale; label: string; className?: string }) {
  return <LocaleSwitcher {...props} query={useSearchParams().toString()} />;
}
