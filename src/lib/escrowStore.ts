import crypto from "crypto";
import fs from "fs";
import path from "path";
import { ethers } from "ethers";
import {
  CARRIERS,
  computeDemurrageSplit,
  type CarrierId,
  type CheckpointSpec,
  type SettlementToken,
  type TradeEscrow,
  type TradeSettlementReceipt,
} from "./types";

interface StoreData {
  escrows: TradeEscrow[];
  receipts: TradeSettlementReceipt[];
  usedAttestationHashes: string[];
  usedStageNullifiers: string[];
}

const isVercel = Boolean(process.env.VERCEL);
const DATA_DIR = isVercel ? "/tmp" : path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "berthclear-store.json");

let cachedStore: StoreData | null = null;
let cachedMtimeMs = 0;

export function normalizeEvmAddress(raw: string): string | null {
  const trimmed = (raw || "").trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) return null;
  try {
    return ethers.getAddress(trimmed.toLowerCase());
  } catch {
    return null;
  }
}

function seedWallet(hex: string): string {
  return ethers.getAddress(hex.toLowerCase());
}

function getReceiptSecret(): string {
  return (
    process.env.BERTHCLEAR_RECEIPT_SECRET ||
    process.env.PRIMUS_APP_SECRET ||
    "berthclear-local-dev-receipt-key"
  );
}

export function signReceiptPayload(payload: string): string {
  return (
    "0x" +
    crypto
      .createHmac("sha256", getReceiptSecret())
      .update(payload)
      .digest("hex")
  );
}

export function computeStageNullifier(
  escrowId: string,
  stageIndex: number,
  waybillRef: string
): string {
  return ethers.keccak256(
    ethers.toUtf8Bytes(
      `${escrowId.trim().toUpperCase()}:${stageIndex}:${waybillRef
        .trim()
        .toUpperCase()}`
    )
  );
}

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 86400 * 1000).toISOString();
}

function pastIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

function buildSeedData(): StoreData {
  const bc7002S1Null = computeStageNullifier("BC7002", 0, "DHLE884210");
  const bc7002S1Att = ethers.keccak256(
    ethers.toUtf8Bytes("seed-att-BC7002-S1-DHLE884210")
  );

  const bc7005S1Null = computeStageNullifier("BC7005", 0, "DPDG409112");
  const bc7005S1Att = ethers.keccak256(
    ethers.toUtf8Bytes("seed-att-BC7005-S1-DPDG409112")
  );
  const bc7005S2Null = computeStageNullifier("BC7005", 1, "DPDG409112");
  const bc7005S2Att = ethers.keccak256(
    ethers.toUtf8Bytes("seed-att-BC7005-S2-DPDG409112")
  );
  const bc7005S3Null = computeStageNullifier("BC7005", 2, "DPDG409112");
  const bc7005S3Att = ethers.keccak256(
    ethers.toUtf8Bytes("seed-att-BC7005-S3-DPDG409112")
  );

  const escrows: TradeEscrow[] = [
    {
      id: "BC7001",
      carrier: "maersk",
      carrierName: CARRIERS.maersk.name,
      cargoCategory: "Precision Semiconductor Equipment",
      originPort: "Shenzhen Port",
      destinationPort: "Rotterdam Europort",
      importerName: "Van Dijk Industrial BV",
      importerWallet: seedWallet("0x81C4d2A19E63b7F052A18D94c3E7B5a201F49a11"),
      exporterName: "Pearl Delta Photonics Ltd",
      exporterWallet: seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
      title: "Shenzhen to Rotterdam Container LC",
      summary:
        "Three stage ocean freight Letter of Credit releasing working capital at origin departure, port customs clearance, and final berth delivery with automatic late demurrage protection.",
      trackingEndpoint: CARRIERS.maersk.trackingHost,
      jsonPath: CARRIERS.maersk.defaultJsonPath,
      settlementToken: "USDC",
      totalValue: 60000,
      settledValue: 0,
      graceDelayHours: 12,
      hourlyDemurrageRate: 250,
      maxDemurrageCap: 6000,
      expiresAt: futureIso(42),
      createdAt: pastIso(72),
      status: "OPEN",
      checkpoints: [
        {
          index: 0,
          code: "S1",
          label: "Origin Vessel Loaded",
          requiredEvent: "GATE_OUT_DEPARTED",
          payoutAmount: 15000,
          settled: false,
        },
        {
          index: 1,
          code: "S2",
          label: "Rotterdam Customs Cleared",
          requiredEvent: "CUSTOMS_RELEASED",
          payoutAmount: 21000,
          settled: false,
        },
        {
          index: 2,
          code: "S3",
          label: "Final Warehouse POD",
          requiredEvent: "DELIVERED_POD",
          payoutAmount: 24000,
          settled: false,
        },
      ],
    },
    {
      id: "BC7002",
      carrier: "dhl",
      carrierName: CARRIERS.dhl.name,
      cargoCategory: "Optical Medical Diagnostics",
      originPort: "Tokyo Narita Hub",
      destinationPort: "Los Angeles Gateway",
      importerName: "Pacific MedTech Supply",
      importerWallet: seedWallet("0x53A9e7B42C18f6D039E72A15B8c4D0F391A62b22"),
      exporterName: "Kyoto BioInstruments KK",
      exporterWallet: seedWallet("0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"),
      title: "Tokyo to Los Angeles Air Express LC",
      summary:
        "Temperature controlled air cargo escrow verified via DHL Express tracking API. Stage 1 departure already released; customs clearance and final delivery remain open.",
      trackingEndpoint: CARRIERS.dhl.trackingHost,
      jsonPath: CARRIERS.dhl.defaultJsonPath,
      settlementToken: "USDC",
      totalValue: 40000,
      settledValue: 10000,
      graceDelayHours: 6,
      hourlyDemurrageRate: 300,
      maxDemurrageCap: 4500,
      expiresAt: futureIso(24),
      createdAt: pastIso(110),
      status: "IN_TRANSIT",
      checkpoints: [
        {
          index: 0,
          code: "S1",
          label: "Narita Airway Pickup",
          requiredEvent: "DEPARTED_ORIGIN",
          payoutAmount: 10000,
          settled: true,
          settledByWallet: seedWallet("0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"),
          settledAt: pastIso(26),
          waybillRef: "DHLE884210",
          delayHours: 0,
          exporterPayout: 10000,
          importerDemurrageRebate: 0,
          nullifierHash: bc7002S1Null,
        },
        {
          index: 1,
          code: "S2",
          label: "US CBP Customs Cleared",
          requiredEvent: "CUSTOMS_CLEARED",
          payoutAmount: 14000,
          settled: false,
        },
        {
          index: 2,
          code: "S3",
          label: "Los Angeles Final POD",
          requiredEvent: "DELIVERED",
          payoutAmount: 16000,
          settled: false,
        },
      ],
    },
    {
      id: "BC7003",
      carrier: "fedex",
      carrierName: CARRIERS.fedex.name,
      cargoCategory: "Cold Chain Biologics Batch",
      originPort: "Hamburg Air Cargo",
      destinationPort: "New York JFK Hub",
      importerName: "Hudson Pharma Logistics",
      importerWallet: seedWallet("0x6F12B8c34A79e5D108C43F26A9b7E1C482D53c33"),
      exporterName: "Elbe LifeSciences GmbH",
      exporterWallet: seedWallet("0x90F79bf6EB2c4f870365E785982E1f101E93b906"),
      title: "Hamburg to New York Cold Chain Escrow",
      summary:
        "High urgency biologics transit covered by USDT escrow with strict 4 hour delivery grace and automated demurrage rebate for cold chain transit delays.",
      trackingEndpoint: CARRIERS.fedex.trackingHost,
      jsonPath: CARRIERS.fedex.defaultJsonPath,
      settlementToken: "USDT",
      totalValue: 48000,
      settledValue: 0,
      graceDelayHours: 4,
      hourlyDemurrageRate: 400,
      maxDemurrageCap: 6400,
      expiresAt: futureIso(18),
      createdAt: pastIso(40),
      status: "OPEN",
      checkpoints: [
        {
          index: 0,
          code: "S1",
          label: "Cold Pack Dispatch",
          requiredEvent: "PICKED_UP",
          payoutAmount: 12000,
          settled: false,
        },
        {
          index: 1,
          code: "S2",
          label: "JFK Customs Clearance",
          requiredEvent: "IMPORT_CLEARED",
          payoutAmount: 16800,
          settled: false,
        },
        {
          index: 2,
          code: "S3",
          label: "Clinical Depot Delivery",
          requiredEvent: "DELIVERED",
          payoutAmount: 19200,
          settled: false,
        },
      ],
    },
    {
      id: "BC7004",
      carrier: "ups",
      carrierName: CARRIERS.ups.name,
      cargoCategory: "Server Rack Networking Modules",
      originPort: "Singapore Changi Hub",
      destinationPort: "Dubai Jebel Ali",
      importerName: "Crescent Cloud Infrastructure",
      importerWallet: seedWallet("0x2E84A1c59B37d6F021E94C73A5b8D2E164F74d44"),
      exporterName: "Straits Silicon Hardware",
      exporterWallet: seedWallet("0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"),
      title: "Singapore to Dubai Intermodal Hardware LC",
      summary:
        "ETH denominated Letter of Credit protecting data center rack hardware deliveries across Changi air freight and Jebel Ali bonded customs.",
      trackingEndpoint: CARRIERS.ups.trackingHost,
      jsonPath: CARRIERS.ups.defaultJsonPath,
      settlementToken: "ETH",
      totalValue: 16,
      settledValue: 0,
      graceDelayHours: 8,
      hourlyDemurrageRate: 0.15,
      maxDemurrageCap: 2.4,
      expiresAt: futureIso(30),
      createdAt: pastIso(54),
      status: "OPEN",
      checkpoints: [
        {
          index: 0,
          code: "S1",
          label: "Changi Export Scan",
          requiredEvent: "ORIGIN_SCAN",
          payoutAmount: 4,
          settled: false,
        },
        {
          index: 1,
          code: "S2",
          label: "Jebel Ali Bonded Release",
          requiredEvent: "CUSTOMS_CLEARED",
          payoutAmount: 5.6,
          settled: false,
        },
        {
          index: 2,
          code: "S3",
          label: "Data Center Dock POD",
          requiredEvent: "DELIVERED",
          payoutAmount: 6.4,
          settled: false,
        },
      ],
    },
    {
      id: "BC7005",
      carrier: "dpd",
      carrierName: CARRIERS.dpd.name,
      cargoCategory: "Luxury Textile & Leather Lot",
      originPort: "Milan Industrial Hub",
      destinationPort: "London Gateway",
      importerName: "Thames Retail Atelier",
      importerWallet: seedWallet("0x7A39D5e12C84f1B067A29E48D3c6B9F251E85e55"),
      exporterName: "Lombardia Craft Exports",
      exporterWallet: seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
      title: "Milan to London Overland Trade Settlement",
      summary:
        "Completed cross border European shipment showcasing an atomic Stage 3 demurrage split where an 18 hour border delay rebated 1,800 USDC back to the importer automatically.",
      trackingEndpoint: CARRIERS.dpd.trackingHost,
      jsonPath: CARRIERS.dpd.defaultJsonPath,
      settlementToken: "USDC",
      totalValue: 25000,
      settledValue: 25000,
      graceDelayHours: 6,
      hourlyDemurrageRate: 150,
      maxDemurrageCap: 3000,
      expiresAt: futureIso(12),
      createdAt: pastIso(190),
      status: "SETTLED",
      checkpoints: [
        {
          index: 0,
          code: "S1",
          label: "Milan Hub Departure",
          requiredEvent: "DISPATCHED",
          payoutAmount: 6250,
          settled: true,
          settledByWallet: seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
          settledAt: pastIso(96),
          waybillRef: "DPDG409112",
          delayHours: 0,
          exporterPayout: 6250,
          importerDemurrageRebate: 0,
          nullifierHash: bc7005S1Null,
        },
        {
          index: 1,
          code: "S2",
          label: "Dover Border Cleared",
          requiredEvent: "CUSTOMS_CLEARED",
          payoutAmount: 8750,
          settled: true,
          settledByWallet: seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
          settledAt: pastIso(48),
          waybillRef: "DPDG409112",
          delayHours: 0,
          exporterPayout: 8750,
          importerDemurrageRebate: 0,
          nullifierHash: bc7005S2Null,
        },
        {
          index: 2,
          code: "S3",
          label: "London Depot POD",
          requiredEvent: "DELIVERED",
          payoutAmount: 10000,
          settled: true,
          settledByWallet: seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
          settledAt: pastIso(14),
          waybillRef: "DPDG409112",
          delayHours: 18,
          exporterPayout: 8200,
          importerDemurrageRebate: 1800,
          nullifierHash: bc7005S3Null,
        },
      ],
    },
    {
      id: "BC7006",
      carrier: "tnt",
      carrierName: CARRIERS.tnt.name,
      cargoCategory: "Lithium Battery Assembly Pack",
      originPort: "Busan Port Terminal",
      destinationPort: "Savannah Berth",
      importerName: "Piedmont EV Manufacturing",
      importerWallet: seedWallet("0x4C71F9a28D52e3B094C61A82F7d3E4B198A96f66"),
      exporterName: "Yeosu Energy Components",
      exporterWallet: seedWallet("0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"),
      title: "Busan to Savannah Industrial Freight LC",
      summary:
        "Heavy manufacturing components settled in USDT with sequential Primus zkTLS waybill proofs across Busan export clearance and Savannah port release.",
      trackingEndpoint: CARRIERS.tnt.trackingHost,
      jsonPath: CARRIERS.tnt.defaultJsonPath,
      settlementToken: "USDT",
      totalValue: 52000,
      settledValue: 0,
      graceDelayHours: 16,
      hourlyDemurrageRate: 220,
      maxDemurrageCap: 5500,
      expiresAt: futureIso(36),
      createdAt: pastIso(22),
      status: "OPEN",
      checkpoints: [
        {
          index: 0,
          code: "S1",
          label: "Busan Export Gate",
          requiredEvent: "DEPARTED_TERMINAL",
          payoutAmount: 13000,
          settled: false,
        },
        {
          index: 1,
          code: "S2",
          label: "Savannah Customs Release",
          requiredEvent: "CUSTOMS_RELEASED",
          payoutAmount: 18200,
          settled: false,
        },
        {
          index: 2,
          code: "S3",
          label: "Assembly Plant POD",
          requiredEvent: "DELIVERED",
          payoutAmount: 20800,
          settled: false,
        },
      ],
    },
  ];

  const r1Sig = signReceiptPayload("BC7005|2|DPDG409112|18|8200|1800|USDC");
  const r2Sig = signReceiptPayload("BC7002|0|DHLE884210|0|10000|0|USDC");

  const receipts: TradeSettlementReceipt[] = [
    {
      receiptId: "BL8402",
      escrowId: "BC7005",
      escrowTitle: "Milan to London Overland Trade Settlement",
      carrier: "dpd",
      carrierName: CARRIERS.dpd.name,
      routeLabel: "Milan Industrial Hub to London Gateway",
      stageIndex: 2,
      stageCode: "S3",
      stageLabel: "London Depot POD",
      exporterName: "Lombardia Craft Exports",
      exporterWallet: seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
      importerName: "Thames Retail Atelier",
      importerWallet: seedWallet("0x7A39D5e12C84f1B067A29E48D3c6B9F251E85e55"),
      waybillRef: "DPDG409112",
      delayHours: 18,
      grossStageAmount: 10000,
      exporterPayout: 8200,
      importerDemurrageRebate: 1800,
      settlementToken: "USDC",
      proofMode: "PRIMUS_ZKTLS_LIVE",
      attestorAddress: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
      attestationHash: bc7005S3Att,
      nullifierHash: bc7005S3Null,
      receiptSignature: r1Sig,
      settledAt: pastIso(14),
    },
    {
      receiptId: "BL8401",
      escrowId: "BC7002",
      escrowTitle: "Tokyo to Los Angeles Air Express LC",
      carrier: "dhl",
      carrierName: CARRIERS.dhl.name,
      routeLabel: "Tokyo Narita Hub to Los Angeles Gateway",
      stageIndex: 0,
      stageCode: "S1",
      stageLabel: "Narita Airway Pickup",
      exporterName: "Kyoto BioInstruments KK",
      exporterWallet: seedWallet("0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"),
      importerName: "Pacific MedTech Supply",
      importerWallet: seedWallet("0x53A9e7B42C18f6D039E72A15B8c4D0F391A62b22"),
      waybillRef: "DHLE884210",
      delayHours: 0,
      grossStageAmount: 10000,
      exporterPayout: 10000,
      importerDemurrageRebate: 0,
      settlementToken: "USDC",
      proofMode: "PRIMUS_ZKTLS_LIVE",
      attestorAddress: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
      attestationHash: bc7002S1Att,
      nullifierHash: bc7002S1Null,
      receiptSignature: r2Sig,
      settledAt: pastIso(26),
    },
  ];

  return {
    escrows,
    receipts,
    usedAttestationHashes: [bc7002S1Att, bc7005S1Att, bc7005S2Att, bc7005S3Att],
    usedStageNullifiers: [bc7002S1Null, bc7005S1Null, bc7005S2Null, bc7005S3Null],
  };
}

function readStore(): StoreData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const stat = fs.statSync(DATA_FILE);
      if (cachedStore && stat.mtimeMs === cachedMtimeMs) {
        return cachedStore;
      }
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as StoreData;
      if (Array.isArray(parsed.escrows) && Array.isArray(parsed.receipts)) {
        cachedStore = parsed;
        cachedMtimeMs = stat.mtimeMs;
        return cachedStore;
      }
    }
  } catch {
    // Fallback to seed
  }
  const seeded = buildSeedData();
  writeStore(seeded);
  return seeded;
}

function writeStore(data: StoreData): void {
  cachedStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
    cachedMtimeMs = fs.statSync(DATA_FILE).mtimeMs;
  } catch {
    // In-memory cache remains active
  }
}

export function listEscrows(filters?: {
  carrier?: string;
  status?: string;
  search?: string;
}): TradeEscrow[] {
  const store = readStore();
  let items = [...store.escrows];
  if (filters?.carrier && filters.carrier !== "all") {
    items = items.filter((e) => e.carrier === filters.carrier);
  }
  if (filters?.status && filters.status !== "all") {
    items = items.filter((e) => e.status === filters.status);
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (e) =>
        e.id.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.carrierName.toLowerCase().includes(q) ||
        e.originPort.toLowerCase().includes(q) ||
        e.destinationPort.toLowerCase().includes(q) ||
        e.importerName.toLowerCase().includes(q) ||
        e.exporterName.toLowerCase().includes(q)
    );
  }
  return items;
}

export function getEscrowById(id: string): TradeEscrow | null {
  const store = readStore();
  const norm = id.trim().toUpperCase();
  return store.escrows.find((e) => e.id.toUpperCase() === norm) || null;
}

export function listReceipts(): TradeSettlementReceipt[] {
  const store = readStore();
  return [...store.receipts];
}

export function getTradeStats() {
  const store = readStore();
  let totalUsdLocked = 0;
  let totalUsdSettled = 0;
  let totalDemurrageRebatedUsd = 0;
  let activeCorridors = 0;

  for (const e of store.escrows) {
    const mult = e.settlementToken === "ETH" ? 3100 : 1;
    totalUsdLocked += e.totalValue * mult;
    totalUsdSettled += e.settledValue * mult;
    if (e.status === "OPEN" || e.status === "IN_TRANSIT") {
      activeCorridors += 1;
    }
  }
  for (const r of store.receipts) {
    const mult = r.settlementToken === "ETH" ? 3100 : 1;
    totalDemurrageRebatedUsd += r.importerDemurrageRebate * mult;
  }

  return {
    totalEscrows: store.escrows.length,
    activeCorridors,
    totalUsdLocked: Math.round(totalUsdLocked),
    totalUsdSettled: Math.round(totalUsdSettled),
    totalDemurrageRebatedUsd: Math.round(totalDemurrageRebatedUsd),
    totalReceipts: store.receipts.length,
  };
}

export interface OpenEscrowInput {
  carrier: CarrierId;
  cargoCategory: string;
  originPort: string;
  destinationPort: string;
  importerName: string;
  importerWallet: string;
  exporterName: string;
  exporterWallet: string;
  title: string;
  summary: string;
  settlementToken: SettlementToken;
  graceDelayHours: number;
  hourlyDemurrageRate: number;
  maxDemurrageCap: number;
  durationDays: number;
  checkpoints: [
    { label: string; payoutAmount: number },
    { label: string; payoutAmount: number },
    { label: string; payoutAmount: number }
  ];
}

export function openEscrow(input: OpenEscrowInput): TradeEscrow {
  const store = readStore();
  const carrierMeta = CARRIERS[input.carrier];
  const id = `BC${7001 + store.escrows.length}`;

  const events: [string, string, string] = [
    "ORIGIN_DEPARTED",
    "CUSTOMS_CLEARED",
    "DELIVERED_POD",
  ];
  const builtCheckpoints = input.checkpoints.map((cp, idx) => ({
    index: idx as 0 | 1 | 2,
    code: (["S1", "S2", "S3"] as const)[idx],
    label: cp.label.trim(),
    requiredEvent: events[idx],
    payoutAmount: Number(cp.payoutAmount),
    settled: false,
  })) as [CheckpointSpec, CheckpointSpec, CheckpointSpec];

  const totalValue = Number(
    (
      builtCheckpoints[0].payoutAmount +
      builtCheckpoints[1].payoutAmount +
      builtCheckpoints[2].payoutAmount
    ).toFixed(4)
  );

  const created: TradeEscrow = {
    id,
    carrier: input.carrier,
    carrierName: carrierMeta.name,
    cargoCategory: input.cargoCategory.trim() || "Commercial Freight Cargo",
    originPort: input.originPort.trim() || carrierMeta.defaultOrigin,
    destinationPort:
      input.destinationPort.trim() || carrierMeta.defaultDestination,
    importerName: input.importerName.trim(),
    importerWallet:
      normalizeEvmAddress(input.importerWallet) ||
      seedWallet("0x81C4d2A19E63b7F052A18D94c3E7B5a201F49a11"),
    exporterName: input.exporterName.trim(),
    exporterWallet:
      normalizeEvmAddress(input.exporterWallet) ||
      seedWallet("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"),
    title: input.title.trim(),
    summary: input.summary.trim(),
    trackingEndpoint: carrierMeta.trackingHost,
    jsonPath: carrierMeta.defaultJsonPath,
    settlementToken: input.settlementToken,
    totalValue,
    settledValue: 0,
    graceDelayHours: Math.max(0, Math.round(input.graceDelayHours)),
    hourlyDemurrageRate: Math.max(0, Number(input.hourlyDemurrageRate)),
    maxDemurrageCap: Math.max(0, Number(input.maxDemurrageCap)),
    expiresAt: futureIso(Math.max(7, Math.min(120, input.durationDays || 30))),
    createdAt: new Date().toISOString(),
    status: "OPEN",
    checkpoints: builtCheckpoints,
  };

  store.escrows.unshift(created);
  writeStore(store);
  return created;
}

export function settleEscrowCheckpoint(params: {
  escrowId: string;
  stageIndex: 0 | 1 | 2;
  callerWallet: string;
  waybillRef: string;
  delayHours: number;
  proofMode: "PRIMUS_ZKTLS_LIVE" | "SANDBOX_SIMULATION";
  attestorAddress: string;
  attestationHash: string;
}):
  | { ok: true; escrow: TradeEscrow; receipt: TradeSettlementReceipt }
  | { ok: false; status: number; error: string } {
  const store = readStore();
  const idx = store.escrows.findIndex(
    (e) => e.id.toUpperCase() === params.escrowId.trim().toUpperCase()
  );
  if (idx === -1) {
    return { ok: false, status: 404, error: "Trade escrow not found." };
  }

  const escrow = store.escrows[idx];
  if (escrow.status === "SETTLED" || escrow.status === "RECLAIMED") {
    return {
      ok: false,
      status: 409,
      error: "This Letter of Credit escrow is already closed.",
    };
  }

  const callerAddr = normalizeEvmAddress(params.callerWallet);
  if (!callerAddr) {
    return { ok: false, status: 400, error: "Valid EVM wallet address required." };
  }

  const importerAddr = normalizeEvmAddress(escrow.importerWallet);
  if (importerAddr && callerAddr === importerAddr) {
    return {
      ok: false,
      status: 403,
      error:
        "Importer wallet cannot self settle checkpoints on its own Letter of Credit.",
    };
  }

  const cp = escrow.checkpoints[params.stageIndex];
  if (!cp) {
    return { ok: false, status: 400, error: "Invalid shipment stage index." };
  }

  if (cp.settled) {
    return {
      ok: false,
      status: 409,
      error: `${cp.code} (${cp.label}) has already been settled.`,
    };
  }

  if (
    params.stageIndex > 0 &&
    !escrow.checkpoints[params.stageIndex - 1].settled
  ) {
    return {
      ok: false,
      status: 422,
      error: `Previous checkpoint ${
        escrow.checkpoints[params.stageIndex - 1].code
      } must clear before settling ${cp.code}.`,
    };
  }

  const cleanWaybill = params.waybillRef.trim();
  if (!cleanWaybill || cleanWaybill.length < 5) {
    return {
      ok: false,
      status: 422,
      error:
        "Explicit carrier waybill reference is required in the zkTLS proof payload.",
    };
  }

  const safeDelay = Math.max(0, Math.round(Number(params.delayHours) || 0));
  const nullifierHash = computeStageNullifier(
    escrow.id,
    params.stageIndex,
    cleanWaybill
  );

  if (store.usedAttestationHashes.includes(params.attestationHash)) {
    return {
      ok: false,
      status: 409,
      error: "Duplicate attestation replay detected and blocked.",
    };
  }
  if (store.usedStageNullifiers.includes(nullifierHash)) {
    return {
      ok: false,
      status: 409,
      error: "Duplicate stage nullifier detected for this escrow and waybill.",
    };
  }

  const split = computeDemurrageSplit({
    stageIndex: params.stageIndex,
    stageAmount: cp.payoutAmount,
    delayHours: safeDelay,
    graceDelayHours: escrow.graceDelayHours,
    hourlyDemurrageRate: escrow.hourlyDemurrageRate,
    maxDemurrageCap: escrow.maxDemurrageCap,
  });

  const settledAt = new Date().toISOString();
  cp.settled = true;
  cp.settledByWallet = callerAddr;
  cp.settledAt = settledAt;
  cp.waybillRef = cleanWaybill;
  cp.delayHours = safeDelay;
  cp.exporterPayout = split.exporterPayout;
  cp.importerDemurrageRebate = split.importerDemurrageRebate;
  cp.nullifierHash = nullifierHash;

  escrow.settledValue = Number(
    (escrow.settledValue + cp.payoutAmount).toFixed(4)
  );
  escrow.status = escrow.checkpoints.every((c) => c.settled)
    ? "SETTLED"
    : "IN_TRANSIT";

  const receiptId = `BL${8401 + store.receipts.length}`;
  const sigPayload = `${escrow.id}|${params.stageIndex}|${cleanWaybill}|${safeDelay}|${split.exporterPayout}|${split.importerDemurrageRebate}|${escrow.settlementToken}`;

  const receipt: TradeSettlementReceipt = {
    receiptId,
    escrowId: escrow.id,
    escrowTitle: escrow.title,
    carrier: escrow.carrier,
    carrierName: escrow.carrierName,
    routeLabel: `${escrow.originPort} to ${escrow.destinationPort}`,
    stageIndex: params.stageIndex,
    stageCode: cp.code,
    stageLabel: cp.label,
    exporterName: escrow.exporterName,
    exporterWallet: escrow.exporterWallet,
    importerName: escrow.importerName,
    importerWallet: escrow.importerWallet,
    waybillRef: cleanWaybill,
    delayHours: safeDelay,
    grossStageAmount: cp.payoutAmount,
    exporterPayout: split.exporterPayout,
    importerDemurrageRebate: split.importerDemurrageRebate,
    settlementToken: escrow.settlementToken,
    proofMode: params.proofMode,
    attestorAddress: params.attestorAddress,
    attestationHash: params.attestationHash,
    nullifierHash,
    receiptSignature: signReceiptPayload(sigPayload),
    settledAt,
  };

  store.usedAttestationHashes.push(params.attestationHash);
  store.usedStageNullifiers.push(nullifierHash);
  store.receipts.unshift(receipt);
  store.escrows[idx] = escrow;
  writeStore(store);

  return { ok: true, escrow, receipt };
}
