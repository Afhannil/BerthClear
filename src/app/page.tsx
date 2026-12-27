"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  Lock,
  Scale,
  ShieldCheck,
  Ship,
} from "lucide-react";
import {
  CARRIER_LIST,
  CARRIERS,
  computeDemurrageSplit,
  formatTokenAmount,
  type CarrierId,
  type TradeEscrow,
} from "@/lib/types";
import { CarrierLogo, TokenLogo } from "@/components/BrandLogos";

interface TradeStats {
  totalEscrows: number;
  activeCorridors: number;
  totalUsdLocked: number;
  totalUsdSettled: number;
  totalDemurrageRebatedUsd: number;
  totalReceipts: number;
}

function statusBadgeText(s: TradeEscrow["status"]): string {
  if (s === "OPEN") return "LC Funded";
  if (s === "IN_TRANSIT") return "In Transit";
  if (s === "SETTLED") return "Cleared & Settled";
  return "Reclaimed";
}

export default function TradeDeskHomePage() {
  const [escrows, setEscrows] = useState<TradeEscrow[]>([]);
  const [stats, setStats] = useState<TradeStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [simCarrier, setSimCarrier] = useState<CarrierId>("maersk");
  const [simDelayHours, setSimDelayHours] = useState<number>(20);

  useEffect(() => {
    let active = true;
    fetch("/api/shipments", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setEscrows(Array.isArray(d.escrows) ? d.escrows : []);
        setStats(d.stats || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const simEscrow = useMemo(() => {
    return escrows.find((e) => e.carrier === simCarrier) || escrows[0] || null;
  }, [escrows, simCarrier]);

  const simSplit = useMemo(() => {
    if (!simEscrow) {
      return {
        billableLateHours: 0,
        importerDemurrageRebate: 0,
        exporterPayout: 0,
      };
    }
    return computeDemurrageSplit({
      stageIndex: 2,
      stageAmount: simEscrow.checkpoints[2].payoutAmount,
      delayHours: simDelayHours,
      graceDelayHours: simEscrow.graceDelayHours,
      hourlyDemurrageRate: simEscrow.hourlyDemurrageRate,
      maxDemurrageCap: simEscrow.maxDemurrageCap,
    });
  }, [simEscrow, simDelayHours]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      {/* Centered Editorial Trade Finance Masthead */}
      <section className="text-center max-w-4xl mx-auto space-y-6 animate-reveal">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#f6c465]/35 bg-[#f6c465]/12 px-4 py-1.5 text-xs font-bold text-[#f6c465]">
          <Compass className="h-3.5 w-3.5 text-[#ff7849]" />
          <span>Programmable Cross Border Letters of Credit on Primus zkTLS</span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-extrabold leading-[1.05] text-[#fbf6ee]">
          Clear Freight Over TLS.{" "}
          <span className="text-harbor-gradient block sm:inline">
            Settle Trade On Arrival.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#dfd5c9] leading-relaxed max-w-2xl mx-auto">
          BerthClear replaces bank Letter of Credit delays with programmable Base ERC20 trade escrows across Maersk, DHL, FedEx, UPS, DPD, and TNT. Verify port departure, customs clearance, and delivery over HTTPS with Primus zkTLS while splitting late demurrage automatically.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
          <Link
            href="/shipments"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] px-6 py-3.5 text-sm font-extrabold text-[#1a1210] hover:brightness-110 transition-all shadow-lg shadow-black/30"
          >
            <span>Inspect Active Shipments</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/open-lc"
            className="inline-flex items-center gap-2 rounded-full border border-[#38e8c6]/45 bg-[#38e8c6]/12 px-6 py-3.5 text-sm font-bold text-[#6ff5db] hover:bg-[#38e8c6]/22 transition-all"
          >
            <Lock className="h-4 w-4" />
            <span>Open Letter of Credit</span>
          </Link>
          <Link
            href="/vault"
            className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.06] px-5 py-3.5 text-sm font-bold text-[#fbf6ee] hover:bg-white/[0.12] transition-all"
          >
            <span>Escrow Contract Studio</span>
          </Link>
        </div>

        {/* Unified Maritime Trade Metrics Ribbon */}
        <div className="cockpit-panel rounded-3xl p-5 sm:p-6 mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 text-left">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-[#b8ab9e] uppercase tracking-wider">
              Locked Trade Capital
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#f6c465]">
              ${(stats?.totalUsdLocked ?? 274600).toLocaleString("en-US")}
            </div>
            <div className="text-[11px] text-[#a6998c]">
              Base ERC20 LC Vaults
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-[#b8ab9e] uppercase tracking-wider">
              Cleared Settlements
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#38e8c6]">
              ${(stats?.totalUsdSettled ?? 35000).toLocaleString("en-US")}
            </div>
            <div className="text-[11px] text-[#a6998c]">
              {stats?.totalReceipts ?? 2} Signed Waybill Receipts
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-[#b8ab9e] uppercase tracking-wider">
              Auto Demurrage Rebated
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#ff936f]">
              ${(stats?.totalDemurrageRebatedUsd ?? 1800).toLocaleString("en-US")}
            </div>
            <div className="text-[11px] text-[#a6998c]">
              Atomic Late Split Refunds
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-[#b8ab9e] uppercase tracking-wider">
              Invoice Privacy
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#fbf6ee]">
              100%
            </div>
            <div className="text-[11px] text-[#a6998c]">
              Zero Commercial Data Leak
            </div>
          </div>
        </div>
      </section>

      {/* Full Width Maritime Corridor & Atomic Demurrage Split Console */}
      <section className="cockpit-panel rounded-3xl p-6 sm:p-8 space-y-6 animate-reveal-1">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ff7849]/20 border border-[#ff7849]/45 text-[#ff936f]">
              <Scale className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fbf6ee]">
                Live Corridor &amp; Atomic Demurrage Split Console
              </h2>
              <p className="text-xs sm:text-sm text-[#c7bbb0]">
                Select any global carrier corridor and simulate Stage 3 delivery delay to preview atomic exporter payout vs importer demurrage rebate.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CARRIER_LIST.map((c) => {
              const selected = c.id === simCarrier;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSimCarrier(c.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                    selected
                      ? "bg-[#f6c465] text-[#1a1210] border-[#f6c465]"
                      : "bg-white/[0.06] text-[#dfd5c9] border-white/15 hover:bg-white/12"
                  }`}
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5 shrink-0">
                    <img
                      src={c.logo}
                      alt={c.shortName}
                      width={14}
                      height={14}
                      className="h-3.5 w-3.5 object-contain"
                    />
                  </span>
                  <span>{c.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {simEscrow && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CarrierLogo carrier={simEscrow.carrier} size={24} />
                  <div>
                    <div className="text-xs font-mono-code text-[#f6c465] font-semibold">
                      {simEscrow.id} | {simEscrow.cargoCategory}
                    </div>
                    <div className="font-display text-lg font-bold text-[#fbf6ee]">
                      {simEscrow.originPort} to {simEscrow.destinationPort}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/15 px-3 py-1 text-xs font-mono-code text-[#38e8c6]">
                  <TokenLogo token={simEscrow.settlementToken} size={14} />
                  <span>
                    {formatTokenAmount(
                      simEscrow.totalValue,
                      simEscrow.settlementToken
                    )}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {simEscrow.checkpoints.map((cp) => (
                  <div
                    key={cp.code}
                    className={`rounded-2xl p-4 border space-y-2 ${
                      cp.index === 2
                        ? "border-[#f6c465]/45 bg-[#f6c465]/10"
                        : cp.settled
                        ? "border-[#38e8c6]/40 bg-[#38e8c6]/12"
                        : "border-white/12 bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs font-bold text-[#f6c465]">
                        {cp.code}
                      </span>
                      <span className="text-[11px] font-semibold text-[#c7bbb0]">
                        {cp.settled
                          ? "Cleared"
                          : cp.index === 2
                          ? "Demurrage Split"
                          : "TLS Gate"}
                      </span>
                    </div>
                    <div className="font-display text-sm font-bold text-[#fbf6ee]">
                      {cp.label}
                    </div>
                    <div className="font-mono-code text-xs font-bold text-[#38e8c6]">
                      {formatTokenAmount(
                        cp.payoutAmount,
                        simEscrow.settlementToken
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c7bbb0] rounded-2xl bg-black/30 border border-white/10 px-4 py-3">
                <span>
                  Grace Window:{" "}
                  <strong className="text-[#fbf6ee]">
                    {simEscrow.graceDelayHours} hrs
                  </strong>
                </span>
                <span>
                  Late Rate:{" "}
                  <strong className="text-[#f6c465]">
                    {formatTokenAmount(
                      simEscrow.hourlyDemurrageRate,
                      simEscrow.settlementToken
                    )}
                    /hr
                  </strong>
                </span>
                <span>
                  Max Cap:{" "}
                  <strong className="text-[#ff936f]">
                    {formatTokenAmount(
                      simEscrow.maxDemurrageCap,
                      simEscrow.settlementToken
                    )}
                  </strong>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#f6c465]/22 bg-black/35 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#dfd5c9]">
                  Simulated Stage 3 Arrival Delay
                </span>
                <span className="font-mono-code text-lg font-bold text-[#ff936f]">
                  {simDelayHours} hrs
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={48}
                step={1}
                value={simDelayHours}
                onChange={(e) => setSimDelayHours(Number(e.target.value))}
                aria-label="Simulated arrival delay in hours"
                className="w-full accent-[#ff7849] cursor-pointer"
              />

              <div className="flex items-center justify-between text-[11px] font-mono-code text-[#a6998c]">
                <span>0h On Time</span>
                <span>Grace {simEscrow.graceDelayHours}h</span>
                <span>48h Late</span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-[#38e8c6]/35 bg-[#38e8c6]/12 p-3.5">
                  <div className="text-[11px] font-semibold text-[#6ff5db]">
                    Exporter Net Payout
                  </div>
                  <div className="mt-1 font-mono-code text-lg font-bold text-[#fbf6ee]">
                    {formatTokenAmount(
                      simSplit.exporterPayout,
                      simEscrow.settlementToken
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#ff7849]/40 bg-[#ff7849]/16 p-3.5">
                  <div className="text-[11px] font-semibold text-[#ffc2ad]">
                    Importer Late Rebate
                  </div>
                  <div className="mt-1 font-mono-code text-lg font-bold text-[#ff936f]">
                    {formatTokenAmount(
                      simSplit.importerDemurrageRebate,
                      simEscrow.settlementToken
                    )}
                  </div>
                </div>
              </div>

              <Link
                href={`/shipments/${simEscrow.id}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 py-3 text-xs font-extrabold text-[#1a1210] transition-all"
              >
                <span>
                  Open {CARRIERS[simCarrier].shortName} Clearance Room (
                  {simEscrow.id})
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Active Trade Corridors Blotter */}
      <section className="space-y-5 animate-reveal-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#fbf6ee]">
              Active Letters of Credit &amp; Port Corridors
            </h2>
            <p className="text-sm text-[#b8ab9e] mt-1">
              Sequential three checkpoint freight escrows with strict waybill binding and zero bank paperwork.
            </p>
          </div>
          <Link
            href="/shipments"
            className="text-sm font-bold text-[#f6c465] hover:text-[#ff936f] inline-flex items-center gap-1.5"
          >
            <span>Browse All {escrows.length} Corridors</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="trade-card rounded-3xl p-8 h-64 animate-pulse" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {escrows.slice(0, 6).map((lc) => {
              const clearedCount = lc.checkpoints.filter((c) => c.settled).length;
              return (
                <Link
                  key={lc.id}
                  href={`/shipments/${lc.id}`}
                  className="trade-card trade-card-hover rounded-2xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-3">
                      <CarrierLogo carrier={lc.carrier} size={22} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code text-xs font-bold text-[#f6c465]">
                            {lc.id}
                          </span>
                          <span className="rounded-full bg-[#38e8c6]/12 border border-[#38e8c6]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#6ff5db]">
                            {statusBadgeText(lc.status)}
                          </span>
                        </div>
                        <h3 className="font-display text-[15px] font-bold text-[#fbf6ee] leading-snug line-clamp-2 min-h-[2.5rem] mt-1">
                          {lc.title}
                        </h3>
                      </div>
                    </div>

                    <div className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-xs font-semibold text-[#dfd5c9] flex items-center justify-between gap-2">
                      <span className="truncate">{lc.originPort}</span>
                      <Ship className="h-3.5 w-3.5 text-[#f6c465] shrink-0" />
                      <span className="truncate text-right">
                        {lc.destinationPort}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {lc.checkpoints.map((cp) => (
                        <div
                          key={cp.code}
                          className={`rounded-lg px-2 py-1.5 text-center border text-[11px] font-mono-code ${
                            cp.settled
                              ? "border-[#38e8c6]/40 bg-[#38e8c6]/14 text-[#6ff5db] font-bold"
                              : "border-white/10 bg-white/[0.04] text-[#b8ab9e]"
                          }`}
                        >
                          <div>{cp.code}</div>
                          <div className="text-[10px]">
                            {cp.settled ? "Cleared" : "Locked"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-mono-code font-bold text-[#fbf6ee]">
                      <TokenLogo token={lc.settlementToken} size={16} />
                      <span>
                        {formatTokenAmount(lc.totalValue, lc.settlementToken)}
                      </span>
                    </span>
                    <span className="font-bold text-[#ff936f]">
                      {clearedCount}/3 Cleared
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Compact 3 Column Cryptographic Protocol Strip */}
      <section className="trade-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#fbf6ee]">
              Why Global Trade Desks Settle on BerthClear
            </h2>
            <p className="text-sm text-[#b8ab9e] mt-1">
              Cryptographic carrier verification replaces weeks of document couriers and contested penalty claims.
            </p>
          </div>
          <Link
            href="/ledger"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#38e8c6] hover:text-[#f6c465]"
          >
            <span>Inspect Customs Ledger</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-white/10 bg-black/25 p-5 space-y-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#f6c465]/15 border border-[#f6c465]/30 text-[#f6c465]">
              <Anchor className="h-5 w-5" />
            </span>
            <h3 className="font-display text-base font-extrabold text-[#fbf6ee]">
              Sequential Port Checkpoints
            </h3>
            <p className="text-xs sm:text-sm text-[#dfd5c9] leading-relaxed">
              Funds release progressively from Origin Pickup (S1) to Customs Clearance (S2) to Final Delivery (S3), giving exporters working capital without counterparty trust.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-5 space-y-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#38e8c6]/15 border border-[#38e8c6]/30 text-[#38e8c6]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="font-display text-base font-extrabold text-[#fbf6ee]">
              Private Carrier TLS Proofs
            </h3>
            <p className="text-xs sm:text-sm text-[#dfd5c9] leading-relaxed">
              Primus zkTLS verifies official carrier API tracking codes directly over HTTPS while hiding unit pricing, factory addresses, and corporate API tokens.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-5 space-y-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff7849]/15 border border-[#ff7849]/30 text-[#ff936f]">
              <FileCheck2 className="h-5 w-5" />
            </span>
            <h3 className="font-display text-base font-extrabold text-[#fbf6ee]">
              Atomic Demurrage Settlement
            </h3>
            <p className="text-xs sm:text-sm text-[#dfd5c9] leading-relaxed">
              When final delivery exceeds contracted grace hours, BerthClearEscrow computes capped hourly demurrage and splits net payout and importer rebate in one transaction.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-white/10 text-xs font-semibold text-[#dfd5c9]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#38e8c6] shrink-0" />
            <span>Official Primus Attestor Key Enforcement</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#f6c465] shrink-0" />
            <span>15 Minute Freshness &amp; Clock Drift Guard</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#ff936f] shrink-0" />
            <span>Sequential Stage &amp; Waybill Nullifier Protection</span>
          </div>
        </div>
      </section>
    </div>
  );
}
