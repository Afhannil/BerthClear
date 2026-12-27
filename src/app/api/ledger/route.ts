import { NextResponse } from "next/server";
import { getTradeStats, listReceipts } from "@/lib/escrowStore";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "json";

  const receipts = listReceipts();
  const stats = getTradeStats();

  if (format === "csv") {
    const header = [
      "Receipt ID",
      "Escrow ID",
      "Carrier",
      "Route",
      "Stage",
      "Waybill Ref",
      "Delay Hours",
      "Exporter Payout",
      "Importer Demurrage Rebate",
      "Settlement Token",
      "Proof Mode",
      "Nullifier Hash",
      "Settled At",
    ];
    const rows = receipts.map((r) =>
      [
        r.receiptId,
        r.escrowId,
        r.carrierName,
        r.routeLabel,
        `${r.stageCode} ${r.stageLabel}`,
        r.waybillRef,
        r.delayHours,
        r.exporterPayout,
        r.importerDemurrageRebate,
        r.settlementToken,
        r.proofMode,
        r.nullifierHash,
        r.settledAt,
      ]
        .map(csvCell)
        .join(",")
    );
    const csv = [header.map(csvCell).join(","), ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="berthclear-trade-ledger.csv"',
        "Cache-Control": "no-store, max-age=0",
      },
    });
  }

  return NextResponse.json(
    { receipts, stats },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
