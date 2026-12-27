import type { TradeEscrow } from "./types";

export interface SandboxTrackingProof {
  waybillRef: string;
  carrier: string;
  stageCode: "S1" | "S2" | "S3";
  clearanceStatus: string;
  delayHours: number;
  portLocation: string;
  trackingEndpoint: string;
  jsonPath: string;
  capturedAt: string;
  attestorNode: string;
}

export function buildSandboxTrackingProof(
  escrow: TradeEscrow,
  stageIndex: 0 | 1 | 2,
  overrideDelayHours?: number
): SandboxTrackingProof {
  const cp = escrow.checkpoints[stageIndex];
  const prefixMap: Record<TradeEscrow["carrier"], string> = {
    maersk: "MAEU",
    dhl: "DHLE",
    fedex: "FDXF",
    ups: "UPSW",
    dpd: "DPDG",
    tnt: "TNTC",
  };
  const suffix = String(712040 + stageIndex * 411);
  const location =
    stageIndex === 0 ? escrow.originPort : escrow.destinationPort;

  return {
    waybillRef: `${prefixMap[escrow.carrier]}${suffix}`,
    carrier: escrow.carrierName,
    stageCode: cp.code,
    clearanceStatus: cp.requiredEvent,
    delayHours:
      typeof overrideDelayHours === "number"
        ? overrideDelayHours
        : stageIndex === 2
        ? 0
        : 0,
    portLocation: location,
    trackingEndpoint: escrow.trackingEndpoint,
    jsonPath: escrow.jsonPath,
    capturedAt: new Date().toISOString(),
    attestorNode: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
  };
}
