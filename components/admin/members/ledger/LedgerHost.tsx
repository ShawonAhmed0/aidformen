"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { LEDGER_EVENT } from "./LedgerLink";

// Loaded on the first name clicked: most visits to these pages open none.
const LedgerDrawer = dynamic(() => import("./LedgerDrawer").then((m) => m.LedgerDrawer), { ssr: false });

/** Waits for a LedgerLink and shows that member's ledger. Mounted once, in the members layout. */
export function LedgerHost() {
  const [memberId, setMemberId] = useState<string | null>(null);

  useEffect(() => {
    const open = (event: Event) => setMemberId((event as CustomEvent<string>).detail);
    window.addEventListener(LEDGER_EVENT, open);
    return () => window.removeEventListener(LEDGER_EVENT, open);
  }, []);

  return memberId ? <LedgerDrawer key={memberId} memberId={memberId} onClose={() => setMemberId(null)} /> : null;
}
