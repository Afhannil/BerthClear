import { NextResponse } from "next/server";
import { ethers } from "ethers";
import {
  getEscrowById,
  normalizeEvmAddress,
  settleEscrowCheckpoint,
} from "@/lib/escrowStore";
import {
  OFFICIAL_PRIMUS_ATTESTOR,
  verifyPrimusAttestationSignature,
} from "@/lib/primusServer";
import type { PrimusAttestationPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

function extractTrackingFields(rawData: string): {
  waybillRef: string;
  delayHours: number;
} {
  try {
    const parsed = JSON.parse(rawData) as Record<string, unknown>;
    const waybillRef =
      typeof parsed.waybillRef === "string"
        ? parsed.waybillRef.trim()
        : typeof parsed.waybill_ref === "string"
        ? parsed.waybill_ref.trim()
        : "";
    const delayRaw =
      parsed.delayHours ?? parsed.delay_hours ?? parsed.lateHours ?? 0;
    const delayHours = Number(delayRaw);
    return {
      waybillRef,
      delayHours: Number.isFinite(delayHours) && delayHours >= 0 ? delayHours : 0,
    };
  } catch {
    return { waybillRef: "", delayHours: 0 };
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body." },
      { status: 400 }
    );
  }

  const escrow = getEscrowById(id);
  if (!escrow) {
    return NextResponse.json(
      { error: "Trade escrow not found." },
      { status: 404 }
    );
  }

  const stageNum = Number(body.stageIndex);
  if (!Number.isInteger(stageNum) || stageNum < 0 || stageNum > 2) {
    return NextResponse.json(
      { error: "stageIndex must be 0, 1, or 2." },
      { status: 400 }
    );
  }
  const stageIndex = stageNum as 0 | 1 | 2;

  const callerWallet = normalizeEvmAddress(String(body.callerWallet || ""));
  if (!callerWallet) {
    return NextResponse.json(
      { error: "Valid EVM caller wallet address is required." },
      { status: 400 }
    );
  }

  // Mode 1: Real signed Primus zkTLS Attestation
  if (body.attestation && typeof body.attestation === "object") {
    const att = body.attestation as PrimusAttestationPayload;
    const check = verifyPrimusAttestationSignature(att);
    if (!check.valid || !check.attestationHash) {
      return NextResponse.json(
        { error: check.reason || "Invalid Primus zkTLS attestation." },
        { status: 422 }
      );
    }

    const attRecipient = normalizeEvmAddress(att.recipient);
    if (!attRecipient || attRecipient !== callerWallet) {
      return NextResponse.json(
        { error: "Attestation recipient does not match caller wallet." },
        { status: 422 }
      );
    }

    const { waybillRef, delayHours } = extractTrackingFields(att.data);
    if (!waybillRef) {
      return NextResponse.json(
        { error: "Attestation data must contain an explicit waybillRef field." },
        { status: 422 }
      );
    }

    const settled = settleEscrowCheckpoint({
      escrowId: escrow.id,
      stageIndex,
      callerWallet,
      waybillRef,
      delayHours,
      proofMode: "PRIMUS_ZKTLS_LIVE",
      attestorAddress: check.recoveredAttestor || OFFICIAL_PRIMUS_ATTESTOR,
      attestationHash: check.attestationHash,
    });

    if (!settled.ok) {
      return NextResponse.json(
        { error: settled.error },
        { status: settled.status }
      );
    }
    return NextResponse.json(
      { escrow: settled.escrow, receipt: settled.receipt },
      { status: 200 }
    );
  }

  // Mode 2: Interactive Sandbox Tracking Proof
  if (body.sandboxProof && typeof body.sandboxProof === "object") {
    const sp = body.sandboxProof as Record<string, unknown>;
    const waybillRef =
      typeof sp.waybillRef === "string" ? sp.waybillRef.trim() : "";
    const delayHours = Number(sp.delayHours ?? 0);

    if (!waybillRef || waybillRef.length < 5) {
      return NextResponse.json(
        { error: "Explicit carrier waybillRef is required (min 5 chars)." },
        { status: 422 }
      );
    }
    if (!Number.isFinite(delayHours) || delayHours < 0) {
      return NextResponse.json(
        { error: "delayHours must be a non negative number." },
        { status: 422 }
      );
    }

    const syntheticHash = ethers.keccak256(
      ethers.toUtf8Bytes(
        `sandbox:${escrow.id}:${stageIndex}:${waybillRef}:${delayHours}:${callerWallet}`
      )
    );

    const settled = settleEscrowCheckpoint({
      escrowId: escrow.id,
      stageIndex,
      callerWallet,
      waybillRef,
      delayHours,
      proofMode: "SANDBOX_SIMULATION",
      attestorAddress: OFFICIAL_PRIMUS_ATTESTOR,
      attestationHash: syntheticHash,
    });

    if (!settled.ok) {
      return NextResponse.json(
        { error: settled.error },
        { status: settled.status }
      );
    }

    return NextResponse.json(
      { escrow: settled.escrow, receipt: settled.receipt },
      { status: 200 }
    );
  }

  return NextResponse.json(
    { error: "Provide either a signed Primus attestation or sandboxProof." },
    { status: 400 }
  );
}
