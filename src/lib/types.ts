export type CarrierId = "maersk" | "dhl" | "fedex" | "ups" | "dpd" | "tnt";

export type SettlementToken = "USDC" | "USDT" | "ETH";

export type EscrowStatus = "OPEN" | "IN_TRANSIT" | "SETTLED" | "RECLAIMED";

export interface CheckpointSpec {
  index: 0 | 1 | 2;
  code: "S1" | "S2" | "S3";
  label: string;
  requiredEvent: string;
  payoutAmount: number;
  settled: boolean;
  settledByWallet?: string;
  settledAt?: string;
  waybillRef?: string;
  delayHours?: number;
  exporterPayout?: number;
  importerDemurrageRebate?: number;
  nullifierHash?: string;
}

export interface TradeEscrow {
  id: string;
  carrier: CarrierId;
  carrierName: string;
  cargoCategory: string;
  originPort: string;
  destinationPort: string;
  importerName: string;
  importerWallet: string;
  exporterName: string;
  exporterWallet: string;
  title: string;
  summary: string;
  trackingEndpoint: string;
  jsonPath: string;
  settlementToken: SettlementToken;
  totalValue: number;
  settledValue: number;
  graceDelayHours: number;
  hourlyDemurrageRate: number;
  maxDemurrageCap: number;
  expiresAt: string;
  createdAt: string;
  status: EscrowStatus;
  checkpoints: [CheckpointSpec, CheckpointSpec, CheckpointSpec];
}

export interface TradeSettlementReceipt {
  receiptId: string;
  escrowId: string;
  escrowTitle: string;
  carrier: CarrierId;
  carrierName: string;
  routeLabel: string;
  stageIndex: 0 | 1 | 2;
  stageCode: "S1" | "S2" | "S3";
  stageLabel: string;
  exporterName: string;
  exporterWallet: string;
  importerName: string;
  importerWallet: string;
  waybillRef: string;
  delayHours: number;
  grossStageAmount: number;
  exporterPayout: number;
  importerDemurrageRebate: number;
  settlementToken: SettlementToken;
  proofMode: "PRIMUS_ZKTLS_LIVE" | "SANDBOX_SIMULATION";
  attestorAddress: string;
  attestationHash: string;
  nullifierHash: string;
  receiptSignature: string;
  settledAt: string;
}

export interface PrimusAttestationPayload {
  recipient: string;
  request: {
    url: string;
    header: string;
    method: string;
    body: string;
  };
  reponseResolve: Array<{
    keyName: string;
    parseType: string;
    parsePath: string;
  }>;
  data: string;
  attConditions: string;
  timestamp: number;
  additionParams: string;
  attestors: Array<{
    attestorAddr: string;
    url: string;
  }>;
  signatures: string[];
}

export interface CarrierMeta {
  id: CarrierId;
  name: string;
  shortName: string;
  logo: string;
  accentHex: string;
  trackingHost: string;
  defaultOrigin: string;
  defaultDestination: string;
  defaultJsonPath: string;
  corridorType: string;
}

export const CARRIERS: Record<CarrierId, CarrierMeta> = {
  maersk: {
    id: "maersk",
    name: "Maersk Ocean Line",
    shortName: "Maersk",
    logo: "/images/carriers/maersk.svg",
    accentHex: "#0099d8",
    trackingHost: "https://api.maersk.com/track/v2/shipments",
    defaultOrigin: "Shenzhen Port",
    defaultDestination: "Rotterdam Europort",
    defaultJsonPath: "$.events[0].clearanceStatus",
    corridorType: "Container Ocean Freight",
  },
  dhl: {
    id: "dhl",
    name: "DHL Express Global",
    shortName: "DHL",
    logo: "/images/carriers/dhl.svg",
    accentHex: "#d40511",
    trackingHost: "https://api-eu.dhl.com/track/shipments",
    defaultOrigin: "Tokyo Narita Hub",
    defaultDestination: "Los Angeles Gateway",
    defaultJsonPath: "$.shipments[0].status.statusCode",
    corridorType: "Priority Air Customs",
  },
  fedex: {
    id: "fedex",
    name: "FedEx Priority Freight",
    shortName: "FedEx",
    logo: "/images/carriers/fedex.svg",
    accentHex: "#4d148c",
    trackingHost: "https://apis.fedex.com/track/v1/trackingnumbers",
    defaultOrigin: "Hamburg Air Cargo",
    defaultDestination: "New York JFK Hub",
    defaultJsonPath: "$.output.completeTrackResults[0].latestStatus",
    corridorType: "Cold Chain Express",
  },
  ups: {
    id: "ups",
    name: "UPS Supply Chain",
    shortName: "UPS",
    logo: "/images/carriers/ups.svg",
    accentHex: "#b6822c",
    trackingHost: "https://onlinetools.ups.com/api/track/v1/details",
    defaultOrigin: "Singapore Changi Hub",
    defaultDestination: "Dubai Jebel Ali",
    defaultJsonPath: "$.trackResponse.shipment[0].package[0].currentStatus",
    corridorType: "Brokered Intermodal",
  },
  dpd: {
    id: "dpd",
    name: "DPD Cross Border",
    shortName: "DPD",
    logo: "/images/carriers/dpd.svg",
    accentHex: "#dc0032",
    trackingHost: "https://api.dpdgroup.com/tracking/v1/parcels",
    defaultOrigin: "Milan Industrial Hub",
    defaultDestination: "London Gateway",
    defaultJsonPath: "$.parcel.deliveryStatus.code",
    corridorType: "European Overland",
  },
  tnt: {
    id: "tnt",
    name: "TNT Heavy Freight",
    shortName: "TNT",
    logo: "/images/carriers/tnt.svg",
    accentHex: "#e65c00",
    trackingHost: "https://express.tnt.com/expressconnect/track/v3",
    defaultOrigin: "Busan Port Terminal",
    defaultDestination: "Savannah Berth",
    defaultJsonPath: "$.consignments[0].deliveryStatus",
    corridorType: "Industrial Air & Sea",
  },
};

export const CARRIER_LIST: CarrierMeta[] = Object.values(CARRIERS);
export const VALID_CARRIER_IDS: CarrierId[] = [
  "maersk",
  "dhl",
  "fedex",
  "ups",
  "dpd",
  "tnt",
];
export const VALID_TOKENS: SettlementToken[] = ["USDC", "USDT", "ETH"];

export const TOKEN_LOGOS: Record<SettlementToken, string> = {
  USDC: "/images/tokens/usdc.svg",
  USDT: "/images/tokens/usdt.svg",
  ETH: "/images/tokens/eth.svg",
};

export function isValidCarrier(value: unknown): value is CarrierId {
  return (
    typeof value === "string" &&
    VALID_CARRIER_IDS.includes(value as CarrierId)
  );
}

export function isValidToken(value: unknown): value is SettlementToken {
  return (
    typeof value === "string" &&
    VALID_TOKENS.includes(value as SettlementToken)
  );
}

export function computeDemurrageSplit(params: {
  stageIndex: 0 | 1 | 2;
  stageAmount: number;
  delayHours: number;
  graceDelayHours: number;
  hourlyDemurrageRate: number;
  maxDemurrageCap: number;
}): {
  billableLateHours: number;
  importerDemurrageRebate: number;
  exporterPayout: number;
} {
  const safeDelay = Math.max(0, Number(params.delayHours) || 0);
  if (params.stageIndex !== 2 || safeDelay <= params.graceDelayHours) {
    return {
      billableLateHours: 0,
      importerDemurrageRebate: 0,
      exporterPayout: Number(params.stageAmount.toFixed(4)),
    };
  }
  const billableLateHours = Math.round(safeDelay - params.graceDelayHours);
  const rawPenalty = billableLateHours * params.hourlyDemurrageRate;
  const capped = Math.min(rawPenalty, params.maxDemurrageCap, params.stageAmount);
  const importerDemurrageRebate = Number(capped.toFixed(4));
  const exporterPayout = Number(
    Math.max(0, params.stageAmount - importerDemurrageRebate).toFixed(4)
  );
  return {
    billableLateHours,
    importerDemurrageRebate,
    exporterPayout,
  };
}

export function formatTokenAmount(
  amount: number,
  token: SettlementToken
): string {
  if (token === "ETH") {
    return `${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    })} ETH`;
  }
  return `${amount.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  })} ${token}`;
}

export function shortAddress(address: string): string {
  if (!address || address.length < 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
