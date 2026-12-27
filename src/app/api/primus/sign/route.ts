import { NextResponse } from "next/server";
import {
  getPrimusServerConfig,
  signPrimusRequestParams,
} from "@/lib/primusServer";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { signParams?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body." },
      { status: 400 }
    );
  }

  const cfg = getPrimusServerConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        error:
          "Live Primus signing is not enabled yet in local preview mode. Add PRIMUS_APP_ID and PRIMUS_APP_SECRET to enable live signing.",
        mode: "preview",
      },
      { status: 503 }
    );
  }

  const signParams =
    typeof body?.signParams === "string" ? body.signParams.trim() : "";
  if (!signParams || signParams.length < 4) {
    return NextResponse.json(
      { error: "Missing or invalid signParams payload." },
      { status: 400 }
    );
  }

  try {
    const signed = await signPrimusRequestParams(signParams);
    return NextResponse.json(signed, {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to sign Primus request.",
      },
      { status: 500 }
    );
  }
}
