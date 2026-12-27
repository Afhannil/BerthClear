import { NextResponse } from "next/server";
import { getEscrowById, listReceipts } from "@/lib/escrowStore";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const escrow = getEscrowById(id);
  if (!escrow) {
    return NextResponse.json(
      { error: "Trade escrow not found." },
      { status: 404 }
    );
  }

  const receipts = listReceipts().filter(
    (r) => r.escrowId.toUpperCase() === escrow.id.toUpperCase()
  );

  return NextResponse.json(
    { escrow, receipts },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
