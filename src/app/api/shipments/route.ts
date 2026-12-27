import { NextResponse } from "next/server";
import {
  getTradeStats,
  listEscrows,
  normalizeEvmAddress,
  openEscrow,
} from "@/lib/escrowStore";
import { isValidCarrier, isValidToken } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const carrier = searchParams.get("carrier") || "all";
  const status = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";

  const escrows = listEscrows({ carrier, status, search });
  const stats = getTradeStats();

  return NextResponse.json(
    { escrows, stats },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body." },
      { status: 400 }
    );
  }

  const carrier = body.carrier;
  if (!isValidCarrier(carrier)) {
    return NextResponse.json(
      { error: "Unsupported logistics carrier selection." },
      { status: 400 }
    );
  }

  const settlementToken = body.settlementToken;
  if (!isValidToken(settlementToken)) {
    return NextResponse.json(
      { error: "Unsupported settlement token. Choose USDC, USDT, or ETH." },
      { status: 400 }
    );
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const importerName =
    typeof body.importerName === "string" ? body.importerName.trim() : "";
  const exporterName =
    typeof body.exporterName === "string" ? body.exporterName.trim() : "";
  const importerWallet = normalizeEvmAddress(String(body.importerWallet || ""));
  const exporterWallet = normalizeEvmAddress(String(body.exporterWallet || ""));

  if (title.length < 6 || importerName.length < 2 || exporterName.length < 2) {
    return NextResponse.json(
      { error: "Provide valid LC title, importer name, and exporter name." },
      { status: 400 }
    );
  }
  if (!importerWallet || !exporterWallet) {
    return NextResponse.json(
      { error: "Valid EVM addresses are required for importer and exporter." },
      { status: 400 }
    );
  }
  if (importerWallet === exporterWallet) {
    return NextResponse.json(
      { error: "Importer and exporter wallets must be distinct addresses." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.checkpoints) || body.checkpoints.length !== 3) {
    return NextResponse.json(
      { error: "Exactly 3 shipment checkpoints are required." },
      { status: 400 }
    );
  }

  const parsedCheckpoints = body.checkpoints.map((item, idx) => {
    const c = item as Record<string, unknown>;
    return {
      label:
        typeof c?.label === "string" && c.label.trim().length > 0
          ? c.label.trim()
          : `Stage ${idx + 1} Clearance`,
      payoutAmount: Number(c?.payoutAmount),
    };
  }) as [
    { label: string; payoutAmount: number },
    { label: string; payoutAmount: number },
    { label: string; payoutAmount: number }
  ];

  for (const cp of parsedCheckpoints) {
    if (!Number.isFinite(cp.payoutAmount) || cp.payoutAmount <= 0) {
      return NextResponse.json(
        { error: "All three checkpoint allocations must be positive amounts." },
        { status: 400 }
      );
    }
  }

  const graceDelayHours = Number(body.graceDelayHours ?? 12);
  const hourlyDemurrageRate = Number(body.hourlyDemurrageRate ?? 0);
  const maxDemurrageCap = Number(body.maxDemurrageCap ?? 0);
  const durationDays = Number(body.durationDays ?? 30);

  if (
    !Number.isFinite(graceDelayHours) ||
    graceDelayHours < 0 ||
    !Number.isFinite(hourlyDemurrageRate) ||
    hourlyDemurrageRate < 0 ||
    !Number.isFinite(maxDemurrageCap) ||
    maxDemurrageCap < 0
  ) {
    return NextResponse.json(
      { error: "Demurrage and grace parameters must be non negative numbers." },
      { status: 400 }
    );
  }

  const created = openEscrow({
    carrier,
    cargoCategory:
      typeof body.cargoCategory === "string" ? body.cargoCategory : "",
    originPort: typeof body.originPort === "string" ? body.originPort : "",
    destinationPort:
      typeof body.destinationPort === "string" ? body.destinationPort : "",
    importerName,
    importerWallet,
    exporterName,
    exporterWallet,
    title,
    summary:
      summary ||
      "Three stage cross border freight Letter of Credit verified by Primus zkTLS with automated late demurrage settlement.",
    settlementToken,
    graceDelayHours,
    hourlyDemurrageRate,
    maxDemurrageCap,
    durationDays: Number.isFinite(durationDays) ? durationDays : 30,
    checkpoints: parsedCheckpoints,
  });

  return NextResponse.json({ escrow: created }, { status: 201 });
}
