"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Filter,
  Plus,
  RotateCcw,
  Search,
  Ship,
} from "lucide-react";
import {
  CARRIER_LIST,
  formatTokenAmount,
  isValidCarrier,
  type TradeEscrow,
} from "@/lib/types";
import { CarrierLogo, TokenLogo } from "@/components/BrandLogos";

function statusLabel(s: TradeEscrow["status"]): string {
  if (s === "OPEN") return "LC Funded";
  if (s === "IN_TRANSIT") return "In Transit";
  if (s === "SETTLED") return "Cleared";
  return "Reclaimed";
}

function ShipmentsInner() {
  const sp = useSearchParams();
  const rawC = sp.get("carrier") || "all";
  const initialCarrier = isValidCarrier(rawC) ? rawC : "all";

  const [escrows, setEscrows] = useState<TradeEscrow[]>([]);
  const [loading, setLoading] = useState(true);
  const [carrierFilter, setCarrierFilter] = useState(initialCarrier);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/shipments", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setEscrows(Array.isArray(d.escrows) ? d.escrows : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return escrows.filter((e) => {
      if (carrierFilter !== "all" && e.carrier !== carrierFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${e.id} ${e.title} ${e.carrierName} ${e.originPort} ${e.destinationPort} ${e.importerName} ${e.exporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [escrows, carrierFilter, statusFilter, query]);

  const resetAll = () => {
    setCarrierFilter("all");
    setStatusFilter("all");
    setQuery("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 animate-reveal">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#f6c465]/35 bg-[#f6c465]/12 px-3.5 py-1 text-xs font-bold text-[#f6c465]">
            <Ship className="h-3.5 w-3.5 text-[#ff7849]" />
            <span>Global Intermodal Escrow Directory</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#fbf6ee]">
            Active Shipments &amp; Letters of Credit
          </h1>
          <p className="text-sm sm:text-base text-[#dfd5c9] max-w-2xl">
            Track live cross border freight escrows, inspect three stage clearance checkpoints, and verify official carrier TLS proofs.
          </p>
        </div>

        <Link
          href="/open-lc"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 px-5 py-3 text-sm font-extrabold text-[#1a1210] transition-all self-start md:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Open New LC</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="trade-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#a6998c] absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by LC ID, origin port, destination, carrier, or company..."
              className="w-full rounded-xl border border-white/15 bg-black/35 pl-10 pr-4 py-2.5 text-sm text-[#fbf6ee] placeholder:text-[#86796e] focus:border-[#f6c465] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#b8ab9e] px-1">
              <Filter className="h-3.5 w-3.5" />
              <span>Status:</span>
            </span>
            {[
              { id: "all", label: "All" },
              { id: "OPEN", label: "LC Funded" },
              { id: "IN_TRANSIT", label: "In Transit" },
              { id: "SETTLED", label: "Cleared" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                  statusFilter === s.id
                    ? "bg-[#f6c465] text-[#1a1210] border-[#f6c465]"
                    : "bg-white/[0.05] text-[#dfd5c9] border-white/15 hover:bg-white/10"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setCarrierFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer ${
              carrierFilter === "all"
                ? "bg-[#ff7849] text-[#1a1210] border-[#ff7849]"
                : "bg-white/[0.05] text-[#dfd5c9] border-white/15 hover:bg-white/10"
            }`}
          >
            All Carriers
          </button>
          {CARRIER_LIST.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCarrierFilter(c.id)}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                carrierFilter === c.id
                  ? "bg-[#ff7849] text-[#1a1210] border-[#ff7849]"
                  : "bg-white/[0.05] text-[#dfd5c9] border-white/15 hover:bg-white/10"
              }`}
            >
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white p-0.5">
                <img
                  src={c.logo}
                  alt={c.shortName}
                  width={12}
                  height={12}
                  className="h-3 w-3 object-contain"
                />
              </span>
              <span>{c.shortName}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="trade-card rounded-2xl p-6 h-72 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="trade-card rounded-3xl p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#fbf6ee]">
            No Matching Freight Escrows
          </h2>
          <p className="text-sm text-[#b8ab9e] max-w-md mx-auto">
            Reset your carrier or search filters to view all active Letter of Credit corridors.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-2 rounded-full bg-[#f6c465] px-5 py-2.5 text-xs font-extrabold text-[#1a1210] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((lc) => (
            <Link
              key={lc.id}
              href={`/shipments/${lc.id}`}
              className="trade-card trade-card-hover rounded-2xl p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CarrierLogo carrier={lc.carrier} size={24} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold text-[#f6c465]">
                        {lc.id}
                      </span>
                      <span className="rounded-full bg-[#38e8c6]/12 border border-[#38e8c6]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#6ff5db]">
                        {statusLabel(lc.status)}
                      </span>
                    </div>
                    <h3 className="font-display text-[15px] font-extrabold text-[#fbf6ee] leading-snug line-clamp-2 min-h-[2.5rem] mt-1">
                      {lc.title}
                    </h3>
                  </div>
                </div>

                <div className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-xs font-semibold text-[#dfd5c9] flex items-center justify-between gap-2">
                  <span className="truncate">{lc.originPort}</span>
                  <Ship className="h-3.5 w-3.5 text-[#f6c465] shrink-0" />
                  <span className="truncate text-right">{lc.destinationPort}</span>
                </div>

                <div className="space-y-1.5">
                  {lc.checkpoints.map((cp) => (
                    <div
                      key={cp.code}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] border ${
                        cp.settled
                          ? "border-[#38e8c6]/35 bg-[#38e8c6]/12 text-[#6ff5db] font-semibold"
                          : "border-white/10 bg-white/[0.03] text-[#dfd5c9]"
                      }`}
                    >
                      <span className="truncate">
                        {cp.code} {cp.label}
                      </span>
                      <span className="font-mono-code font-bold shrink-0 ml-2">
                        {cp.settled
                          ? "Settled"
                          : formatTokenAmount(cp.payoutAmount, lc.settlementToken)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono-code font-bold text-[#fbf6ee]">
                  <TokenLogo token={lc.settlementToken} size={15} />
                  <span>{formatTokenAmount(lc.totalValue, lc.settlementToken)}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#f6c465]">
                  <span>Clearance Room</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShipmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-[#b8ab9e]">
          Loading trade corridors...
        </div>
      }
    >
      <ShipmentsInner />
    </Suspense>
  );
}
