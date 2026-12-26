"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

import { createMemberClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function SignOutButton({ locale, label }: { locale: "bn" | "en"; label: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await createMemberClient().auth.signOut();
        router.push(`/${locale}`);
        router.refresh();
      }}
    >
      <LogOut aria-hidden="true" />
      {label}
    </Button>
  );
}
