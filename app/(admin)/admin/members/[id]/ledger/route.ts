import { requireAdmin } from "@/lib/actions/shared";
import { getMemberLedger } from "@/lib/content/outreach";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One member's payments, comments and contact history, for the ledger drawer. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: 403 });

  const { id } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!UUID.test(id)) return Response.json({ error: "not found" }, { status: 404, headers });
  try {
    const ledger = await getMemberLedger(id);
    return ledger
      ? Response.json(ledger, { headers })
      : Response.json({ error: "not found" }, { status: 404, headers });
  } catch (problem) {
    console.warn("[ledger]", problem);
    return Response.json({ error: "unavailable" }, { status: 503, headers });
  }
}
