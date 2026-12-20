"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Today in Dhaka. Read in the browser: the page itself is static, so a date rendered into it would be the deploy's. */
export function PadDate({ locale }: { locale: "bn" | "en" }) {
  const today = useSyncExternalStore(
    never,
    () =>
      new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
        timeZone: "Asia/Dhaka",
        day: "numeric",
        month: locale === "bn" ? "long" : "short",
        year: "numeric",
      }).format(new Date()),
    () => ""
  );
  return (
    <span className="inline-block min-w-28 sm:min-w-36 border-b border-dotted border-ink-400 px-1 text-center font-medium text-ink-900">
      {today || "\u00a0"}
    </span>
  );
}
