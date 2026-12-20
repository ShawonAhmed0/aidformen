import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PaymentOutcome } from "@/components/members/PaymentOutcome";
import { Container } from "@/components/ui/container";
import { getMyMembership } from "@/lib/content/members";
import { isLocale } from "@/lib/i18n/config";
import { membershipCopy } from "@/lib/i18n/membership";

type Params = Promise<{ lang: string; id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: membershipCopy[lang].receipt.title, robots: { index: false, follow: false } };
}

/** One of the signed-in member's own payments; the join form ends here. */
export default async function PaymentReceiptPage({ params }: { params: Params }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();

  const mine = await getMyMembership();
  if (!mine) redirect(`/${lang}/login`);
  const payment = mine.payments.find((p) => p.id === id);
  if (!mine.member || !payment) notFound();

  return (
    <main className="bg-surface-sunken py-6 sm:py-12">
      <Container className="max-w-5xl">
        <PaymentOutcome locale={lang} member={mine.member} payment={payment} />
      </Container>
    </main>
  );
}
