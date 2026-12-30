"use client";

import Link from "next/link";

/** A LedgerLink asks LedgerHost (in the members layout) for a member's ledger. */
export const LEDGER_EVENT = "aidformen:open-ledger";

/**
 * A member's name: opens their ledger beside the page, so the list keeps its
 * place. Still a real link, so a new tab or a middle click gets the full page.
 */
export function LedgerLink({
  memberId,
  className,
  children,
}: {
  memberId: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={`/admin/members/${memberId}`}
      prefetch={false}
      aria-haspopup="dialog"
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.dispatchEvent(new CustomEvent(LEDGER_EVENT, { detail: memberId }));
      }}
    >
      {children}
    </Link>
  );
}
