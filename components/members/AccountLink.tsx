"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, UserRound } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { createMemberClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * "Log in" at the top of the membership pages, or "My account" once signed in.
 * Read in the browser, so the pages stay static.
 */
export function AccountLink({
  locale,
  login,
  account,
  hint,
  solid,
  className,
}: {
  locale: string;
  login: string;
  account: string;
  /** Said before the button while signed out ("Already registered?"). */
  hint?: string;
  /** White instead of outlined: where it is the only thing in its row. */
  solid?: boolean;
  className?: string;
}) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void createMemberClient()
      .auth.getSession()
      .then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  const Icon = signedIn ? UserRound : LogIn;
  const link = (
    <Link
      href={`/${locale}/${signedIn ? "account" : "login"}`}
      className={cn(
        solid
          ? buttonVariants({ variant: "onDark" })
          : cn(buttonVariants({ variant: "outlineOnDark" }), "bg-brand-950/40"),
        "px-4 text-sm",
        className
      )}
    >
      <Icon aria-hidden="true" />
      {signedIn ? account : login}
    </Link>
  );
  if (!hint || signedIn) return link;
  return (
    <span className="flex items-center gap-3">
      <span className="hidden text-sm text-brand-100 sm:inline">{hint}</span>
      {link}
    </span>
  );
}
