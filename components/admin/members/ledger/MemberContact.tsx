"use client";

import { useRouter } from "next/navigation";

import { ContactPanel } from "./ContactPanel";

/** ContactPanel on the member page, where a change is re-read from the server. */
export function MemberContact({ member }: { member: React.ComponentProps<typeof ContactPanel>["member"] }) {
  const router = useRouter();
  return <ContactPanel member={member} onChanged={() => router.refresh()} />;
}
