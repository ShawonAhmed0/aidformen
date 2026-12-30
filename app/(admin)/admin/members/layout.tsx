import { LedgerHost } from "@/components/admin/members/ledger/LedgerHost";

/** One ledger drawer for every member page: a member's name anywhere opens it. */
export default function AdminMembersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <LedgerHost />
    </>
  );
}
