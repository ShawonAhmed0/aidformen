"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, UserRound } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * "Log in" at the top of the membership pages, or "My account" once signed in.
 * Read in the browser, so the pages stay static.
 */
export function AccountLink({
  locale,
  login,
  account,
  className,
}: {
  locale: string;
  login: string;
  account: string;
  className?: string;
}) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void createClient()
      .auth.getSession()
      .then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  const Icon = signedIn ? UserRound : LogIn;
  return (
    <Link
      href={`/${locale}/${signedIn ? "account" : "login"}`}
      className={cn(buttonVariants({ variant: "outlineOnDark" }), "bg-brand-950/40 px-4 text-sm", className)}
    >
      <Icon aria-hidden="true" />
      {signedIn ? account : login}
    </Link>
  );
}
