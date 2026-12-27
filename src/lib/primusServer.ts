import { ethers } from "ethers";
import type { PrimusAttestationPayload } from "./types";

export const OFFICIAL_PRIMUS_ATTESTOR =
  "0x5Ed3176045F68617B0958a61ac1868875C98C14d";

export const MAX_PROOF_AGE_MS = 15 * 60 * 1000;
export const MAX_FUTURE_SKEW_MS = 2 * 60 * 1000;

export function normalizePrivateKey(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!/^0x[a-fA-F0-9]{1,64}$/.test(trimmed)) return "";
  const hex = trimmed.slice(2).padStart(64, "0");
  if (/^0+$/.test(hex)) return "";
  return `0x${hex}`;
}

export function getPrimusServerConfig() {
  const appId = (
    process.env.PRIMUS_APP_ID ||
    process.env.NEXT_PUBLIC_PRIMUS_APP_ID ||
    ""
  ).trim();
  const appSecret = normalizePrivateKey(process.env.PRIMUS_APP_SECRET || "");
  const templateId = (
    process.env.NEXT_PUBLIC_CARGO_TEMPLATE_ID || "berthclear-waybill-v1"
  ).trim();

  const configured =
    /^0x[a-fA-F0-9]{40}$/.test(appId) && /^0x[a-fA-F0-9]{64}$/.test(appSecret);

  return {
    configured,
    appId,
    appSecret,
    templateId,
    attestorAddress: OFFICIAL_PRIMUS_ATTESTOR,
  };
}

/**
 * Produces bit-for-bit identical signing envelopes to @primuslabs/zktls-js-sdk sign().
 */
export async function signPrimusRequestParams(signParams: string): Promise<{
  appId: string;
  signParams: string;
  signature: string;
  signResult: string;
  signedAt: string;
}> {
  const cfg = getPrimusServerConfig();
  if (!cfg.configured) {
    throw new Error(
      "Primus server credentials are not configured yet. Running in local preview mode."
    );
  }
  if (!signParams || typeof signParams !== "string" || signParams.length < 4) {
    throw new Error("Invalid signParams payload.");
  }

  let attRequest: unknown = signParams;
  try {
    attRequest = JSON.parse(signParams);
  } catch {
    attRequest = signParams;
  }

  const wallet = new ethers.Wallet(cfg.appSecret);
  const digest = ethers.keccak256(ethers.toUtf8Bytes(signParams));
  const signature = await wallet.signMessage(digest);
  const signResult = JSON.stringify({
    attRequest,
    appSignature: signature,
  });

  return {
    appId: cfg.appId,
    signParams,
    signature,
    signResult,
    signedAt: new Date().toISOString(),
  };
}

export function encodeAttestationDigest(
  attestation: PrimusAttestationPayload
): string {
  const abiCoder = ethers.AbiCoder.defaultAbiCoder();
  const encoded = abiCoder.encode(
    [
      "address",
      "string",
      "string",
      "string",
      "string",
      "string",
      "string",
      "uint64",
      "string",
    ],
    [
      ethers.getAddress(attestation.recipient.toLowerCase()),
      attestation.request.url,
      attestation.request.header,
      attestation.request.method,
      attestation.request.body,
      attestation.data,
      attestation.attConditions,
      BigInt(attestation.timestamp),
      attestation.additionParams,
    ]
  );
  return ethers.keccak256(encoded);
}

export function verifyPrimusAttestationSignature(
  attestation: PrimusAttestationPayload
): {
  valid: boolean;
  reason?: string;
  attestationHash?: string;
  recoveredAttestor?: string;
} {
  try {
    if (!attestation || typeof attestation !== "object") {
      return { valid: false, reason: "Missing attestation object." };
    }
    if (
      !attestation.recipient ||
      !/^0x[a-fA-F0-9]{40}$/.test(attestation.recipient)
    ) {
      return { valid: false, reason: "Invalid attestation recipient wallet." };
    }
    if (
      !attestation.request ||
      typeof attestation.request.url !== "string" ||
      !attestation.request.url.startsWith("https://")
    ) {
      return {
        valid: false,
        reason: "Attestation request URL must use HTTPS.",
      };
    }
    if (
      !Array.isArray(attestation.attestors) ||
      attestation.attestors.length === 0
    ) {
      return { valid: false, reason: "Missing attestor metadata." };
    }
    if (
      !Array.isArray(attestation.signatures) ||
      attestation.signatures.length === 0
    ) {
      return { valid: false, reason: "Missing cryptographic signature." };
    }

    const rawAttestor = attestation.attestors[0]?.attestorAddr || "";
    if (!/^0x[a-fA-F0-9]{40}$/.test(rawAttestor)) {
      return { valid: false, reason: "Malformed attestor address." };
    }

    const normalizedAttestor = ethers.getAddress(rawAttestor.toLowerCase());
    const canonicalOfficial = ethers.getAddress(OFFICIAL_PRIMUS_ATTESTOR);
    if (normalizedAttestor !== canonicalOfficial) {
      return {
        valid: false,
        reason:
          "Untrusted attestor address. Only the official Primus attestor is accepted.",
      };
    }

    const ts = Number(attestation.timestamp);
    if (!Number.isFinite(ts) || ts <= 0) {
      return { valid: false, reason: "Invalid attestation timestamp." };
    }
    const tsMs = ts > 1e12 ? ts : ts * 1000;
    const now = Date.now();
    if (now - tsMs > MAX_PROOF_AGE_MS) {
      return {
        valid: false,
        reason: "Attestation proof is stale (older than 15 minutes).",
      };
    }
    if (tsMs - now > MAX_FUTURE_SKEW_MS) {
      return {
        valid: false,
        reason: "Attestation timestamp is too far in the future.",
      };
    }

    const digest = encodeAttestationDigest(attestation);
    const sig = attestation.signatures[0];
    let recovered: string;
    try {
      recovered = ethers.verifyMessage(ethers.getBytes(digest), sig);
    } catch {
      return { valid: false, reason: "Invalid ECDSA signature format." };
    }

    if (ethers.getAddress(recovered) !== canonicalOfficial) {
      return {
        valid: false,
        reason: "Signature does not match the official Primus attestor key.",
      };
    }

    return {
      valid: true,
      attestationHash: digest,
      recoveredAttestor: recovered,
    };
  } catch (err) {
    return {
      valid: false,
      reason:
        err instanceof Error ? err.message : "Attestation verification failed.",
    };
  }
}
