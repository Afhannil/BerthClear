import { NextResponse } from "next/server";
import { getPrimusServerConfig } from "@/lib/primusServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getPrimusServerConfig();
  return NextResponse.json(
    {
      configured: cfg.configured,
      mode: cfg.configured ? "live" : "preview",
      appId: cfg.configured ? cfg.appId : "",
      templateId: cfg.templateId,
      attestorAddress: cfg.attestorAddress,
      checkedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
