"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Layers,
  ShieldCheck,
} from "lucide-react";
import {
  BASE_NETWORKS,
  BERTHCLEAR_ESCROW_SOLIDITY,
  encodeExtendGraceCalldata,
  encodeOpenTradeEscrowCalldata,
  encodeReclaimEscrowCalldata,
  encodeSettleCheckpointCalldata,
  resolveTokenAddress,
} from "@/lib/onchain";
import { copyTextSafe } from "@/lib/clipboard";
import type { TradeEscrow } from "@/lib/types";
import { CarrierLogo, TokenLogo } from "@/components/BrandLogos";

type FnTab = "open" | "settle" | "grace" | "reclaim";

export default function VaultStudioPage() {
  const [networkKey, setNetworkKey] = useState<"baseSepolia" | "baseMainnet">(
    "baseSepolia"
  );
  const [escrows, setEscrows] = useState<TradeEscrow[]>([]);
  const [selectedId, setSelectedId] = useState("BC7001");
  const [selectedStage, setSelectedStage] = useState<0 | 1 | 2>(2);
  const [fnTab, setFnTab] = useState<FnTab>("open");
  const [copiedKey, setCopiedKey] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/shipments", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const list = Array.isArray(d.escrows) ? (d.escrows as TradeEscrow[]) : [];
        setEscrows(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const net = BASE_NETWORKS[networkKey];
  const activeEscrow = useMemo(
    () => escrows.find((e) => e.id === selectedId) || escrows[0] || null,
    [escrows, selectedId]
  );

  const calldata = useMemo(() => {
    if (!activeEscrow) return "0x";
    try {
      if (fnTab === "open") {
        return encodeOpenTradeEscrowCalldata(activeEscrow, networkKey);
      }
      if (fnTab === "settle") {
        return encodeSettleCheckpointCalldata(
          activeEscrow,
          selectedStage,
          `${activeEscrow.carrier.toUpperCase()}881204`,
          selectedStage === 2 ? 18 : 0
        );
      }
      if (fnTab === "grace") {
        return encodeExtendGraceCalldata(activeEscrow, 12);
      }
      return encodeReclaimEscrowCalldata(activeEscrow);
    } catch {
      return "0x";
    }
  }, [activeEscrow, fnTab, networkKey, selectedStage]);

  const handleCopy = async (k: string, val: string) => {
    await copyTextSafe(val);
    setCopiedKey(k);
    setTimeout(() => setCopiedKey(""), 1600);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 animate-reveal">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#f6c465]/35 bg-[#f6c465]/12 px-3.5 py-1 text-xs font-bold text-[#f6c465]">
            <Cpu className="h-3.5 w-3.5 text-[#ff7849]" />
            <span>Solidity 0.8.24 &amp; Live Base Calldata Encoder</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#fbf6ee]">
            BerthClearEscrow Contract Studio
          </h1>
          <p className="text-sm sm:text-base text-[#dfd5c9] max-w-2xl">
            Inspect the complete IPrimusZKTLS trade escrow contract with atomic late demurrage splitting and encode live ethers v6 calldata on Base.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f6c465]/25 bg-black/40 p-1.5 self-start md:self-auto">
          {(["baseSepolia", "baseMainnet"] as const).map((k) => {
            const spec = BASE_NETWORKS[k];
            const active = networkKey === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setNetworkKey(k)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[#f6c465] text-[#1a1210]"
                    : "text-[#dfd5c9] hover:text-[#fbf6ee]"
                }`}
              >
                <img
                  src="/images/tokens/base.png"
                  alt="Base"
                  width={16}
                  height={16}
                  className="h-4 w-4 rounded-full object-contain"
                />
                <span>{spec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Network Addresses */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="trade-card rounded-2xl p-4 space-y-1">
          <div className="text-xs font-bold text-[#b8ab9e]">
            Official Primus Verifier ({net.label})
          </div>
          <div className="font-mono-code text-xs font-semibold text-[#38e8c6] break-all">
            {net.primusVerifier}
          </div>
          <div className="text-[11px] text-[#a6998c]">Chain ID: {net.chainId}</div>
        </div>

        <div className="trade-card rounded-2xl p-4 space-y-1">
          <div className="text-xs font-bold text-[#b8ab9e]">
            Settlement Token ({activeEscrow?.settlementToken || "USDC"})
          </div>
          <div className="font-mono-code text-xs font-semibold text-[#f6c465] break-all">
            {resolveTokenAddress(
              activeEscrow?.settlementToken || "USDC",
              networkKey
            )}
          </div>
          <div className="text-[11px] text-[#a6998c]">Base ERC20 Asset</div>
        </div>

        <div className="trade-card rounded-2xl p-4 space-y-1">
          <div className="text-xs font-bold text-[#b8ab9e]">
            Canonical Primus Attestor
          </div>
          <div className="font-mono-code text-xs font-semibold text-[#ff936f] break-all">
            0x5Ed3176045F68617B0958a61ac1868875C98C14d
          </div>
          <div className="text-[11px] text-[#a6998c]">Pinned Constructor Guard</div>
        </div>
      </div>

      {/* Cockpit Calldata Builder */}
      <div className="cockpit-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#f6c465]" />
            <h2 className="font-display text-xl font-bold text-[#fbf6ee]">
              Live Ethers v6 Calldata Encoder
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "open", label: "openTradeEscrow" },
                { id: "settle", label: "settleCheckpoint" },
                { id: "grace", label: "extendDeliveryGrace" },
                { id: "reclaim", label: "reclaimExpiredEscrow" },
              ] as Array<{ id: FnTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFnTab(t.id)}
                className={`rounded-full px-3.5 py-2 text-xs font-mono-code font-bold border transition-all cursor-pointer ${
                  fnTab === t.id
                    ? "bg-[#ff7849] border-[#ff7849] text-[#1a1210]"
                    : "bg-white/[0.06] border-white/15 text-[#dfd5c9] hover:bg-white/12"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 space-y-1.5">
            <label htmlFor="escrowSelect" className="block text-xs font-semibold text-[#dfd5c9]">
              Target Letter of Credit Escrow
            </label>
            <select
              id="escrowSelect"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#191314] px-3.5 py-2.5 text-sm text-[#fbf6ee]"
            >
              {escrows.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.id} ({e.carrierName} | {e.totalValue} {e.settlementToken})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <span className="block text-xs font-semibold text-[#dfd5c9]">
              Checkpoint Stage (for settleCheckpoint)
            </span>
            <div className="grid grid-cols-3 gap-2">
              {([0, 1, 2] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedStage(idx)}
                  className={`rounded-xl py-2 text-xs font-mono-code font-bold border cursor-pointer ${
                    selectedStage === idx
                      ? "bg-[#f6c465] text-[#1a1210] border-[#f6c465]"
                      : "bg-white/[0.06] text-[#dfd5c9] border-white/15"
                  }`}
                >
                  Stage {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeEscrow && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#dfd5c9] rounded-2xl border border-white/12 bg-black/30 px-4 py-3">
            <div className="flex items-center gap-2">
              <CarrierLogo carrier={activeEscrow.carrier} size={18} />
              <span className="font-bold text-[#fbf6ee]">
                {activeEscrow.title}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono-code text-[#f6c465]">
              <TokenLogo token={activeEscrow.settlementToken} size={15} />
              <span>
                {activeEscrow.totalValue} {activeEscrow.settlementToken}
              </span>
            </div>
            <span className="font-mono-code text-[#b8ab9e]">
              Grace {activeEscrow.graceDelayHours}h
            </span>
          </div>
        )}

        <div className="rounded-2xl border border-white/12 bg-black/45 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#38e8c6] font-mono-code">
              Encoded Hex Calldata ({calldata.length} chars)
            </span>
            <button
              type="button"
              onClick={() => handleCopy("calldata", calldata)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-bold text-[#f6c465] hover:bg-white/15 cursor-pointer"
            >
              {copiedKey === "calldata" ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#38e8c6]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Calldata</span>
                </>
              )}
            </button>
          </div>
          <div className="font-mono-code text-[11px] text-[#f6c465]/90 break-all max-h-36 overflow-y-auto leading-relaxed">
            {calldata}
          </div>
        </div>
      </div>

      {/* Full Verbatim Solidity Source */}
      <div className="cockpit-panel rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-[#ff936f]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#fbf6ee]">
                contracts/BerthClearEscrow.sol
              </h2>
              <p className="text-xs text-[#b8ab9e]">
                Complete verbatim Solidity contract with sequential checkpoint clearance and atomic late demurrage splitting.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleCopy("sol", BERTHCLEAR_ESCROW_SOLIDITY)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 px-4 py-2 text-xs font-extrabold text-[#1a1210] cursor-pointer"
          >
            {copiedKey === "sol" ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Copied Source</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Solidity</span>
              </>
            )}
          </button>
        </div>

        <pre className="rounded-2xl border border-white/12 bg-[#110d0e] p-5 font-mono-code text-xs text-[#e6dfd3] overflow-x-auto max-h-[520px] overflow-y-auto leading-relaxed">
          {BERTHCLEAR_ESCROW_SOLIDITY}
        </pre>

        <div className="flex flex-wrap items-center gap-5 text-xs text-[#dfd5c9]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#38e8c6]" />
            <span>4 Core Trade Escrow Functions</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#f6c465]" />
            <span>Sequential S1 to S2 to S3 Enforcement</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#ff936f]" />
            <span>Atomic Stage 3 Demurrage Split</span>
          </span>
        </div>
      </div>
    </div>
  );
}
