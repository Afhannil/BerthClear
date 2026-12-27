"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  CARRIER_LIST,
  formatTokenAmount,
  shortAddress,
  type TradeSettlementReceipt,
} from "@/lib/types";
import { copyTextSafe } from "@/lib/clipboard";
import { CarrierLogo, TokenLogo } from "@/components/BrandLogos";

export default function CustomsLedgerPage() {
  const [receipts, setReceipts] = useState<TradeSettlementReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [carrierFilter, setCarrierFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [activeReceipt, setActiveReceipt] =
    useState<TradeSettlementReceipt | null>(null);
  const [copiedField, setCopiedField] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/ledger", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setReceipts(Array.isArray(d.receipts) ? d.receipts : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeReceipt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveReceipt(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeReceipt]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return receipts.filter((r) => {
      if (carrierFilter !== "all" && r.carrier !== carrierFilter) return false;
      if (q) {
        const hay =
          `${r.receiptId} ${r.escrowId} ${r.carrierName} ${r.routeLabel} ${r.waybillRef} ${r.exporterName} ${r.nullifierHash}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [receipts, carrierFilter, query]);

  const copyVal = async (key: string, val: string) => {
    await copyTextSafe(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(""), 1500);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 animate-reveal">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#38e8c6]/35 bg-[#38e8c6]/12 px-3.5 py-1 text-xs font-bold text-[#6ff5db]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#38e8c6]" />
            <span>Cryptographic Bill of Lading Registry</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#fbf6ee]">
            Public Customs &amp; Settlement Ledger
          </h1>
          <p className="text-sm sm:text-base text-[#dfd5c9] max-w-2xl">
            Audit verified freight clearances, exporter releases, atomic importer demurrage rebates, and burned stage nullifiers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/api/ledger?format=csv"
            download="berthclear-trade-ledger.csv"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 px-4 py-2.5 text-xs font-extrabold text-[#1a1210] transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </a>
          <a
            href="/api/ledger"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-[#fbf6ee] hover:bg-white/12 transition-all"
          >
            <FileJson className="h-4 w-4 text-[#f6c465]" />
            <span>Raw JSON</span>
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="trade-card rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#a6998c] absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by receipt ID, LC ID, waybill ref, port, or nullifier..."
            className="w-full rounded-xl border border-white/15 bg-black/35 pl-10 pr-4 py-2.5 text-sm text-[#fbf6ee] placeholder:text-[#86796e] focus:border-[#f6c465] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setCarrierFilter("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              carrierFilter === "all"
                ? "bg-[#f6c465] text-[#1a1210] border-[#f6c465]"
                : "bg-white/[0.05] text-[#dfd5c9] border-white/15"
            }`}
          >
            All
          </button>
          {CARRIER_LIST.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCarrierFilter(c.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                carrierFilter === c.id
                  ? "bg-[#f6c465] text-[#1a1210] border-[#f6c465]"
                  : "bg-white/[0.05] text-[#dfd5c9] border-white/15"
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

      {/* Ledger Table */}
      <div className="trade-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#b8ab9e]">
            Loading customs audit ledger...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="font-display text-lg font-bold text-[#fbf6ee]">
              No Matching Waybill Receipts
            </div>
            <p className="text-xs text-[#b8ab9e]">
              Clear your search filter or settle an open checkpoint inside any shipment clearance room.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-black/40 border-b border-white/10 text-[#f6c465] text-[11px] uppercase tracking-wider">
                  <th className="py-3.5 px-5">Receipt &amp; LC</th>
                  <th className="py-3.5 px-4">Carrier &amp; Corridor</th>
                  <th className="py-3.5 px-4">Waybill &amp; Timing</th>
                  <th className="py-3.5 px-4">Exporter Payout</th>
                  <th className="py-3.5 px-4">Demurrage Rebate</th>
                  <th className="py-3.5 px-5 text-right">Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08] text-xs">
                {filtered.map((r) => (
                  <tr
                    key={r.receiptId}
                    className="hover:bg-white/[0.04] transition-colors"
                  >
                    <td className="py-4 px-5">
                      <div className="font-mono-code font-bold text-[#f6c465]">
                        {r.receiptId}
                      </div>
                      <div className="text-[11px] text-[#b8ab9e] mt-0.5">
                        {r.escrowId} | {r.stageCode} {r.stageLabel}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2.5">
                        <CarrierLogo carrier={r.carrier} size={18} />
                        <div>
                          <div className="font-bold text-[#fbf6ee]">
                            {r.carrierName}
                          </div>
                          <div className="text-[11px] text-[#b8ab9e]">
                            {r.routeLabel}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono-code">
                      <div className="font-bold text-[#fbf6ee]">
                        {r.waybillRef}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 font-semibold ${
                          r.delayHours > 0 ? "text-[#ff936f]" : "text-[#38e8c6]"
                        }`}
                      >
                        {r.delayHours > 0
                          ? `${r.delayHours}h Late Split`
                          : "On Time Clearance"}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="inline-flex items-center gap-1.5 font-mono-code font-bold text-[#38e8c6]">
                        <TokenLogo token={r.settlementToken} size={15} />
                        <span>
                          {formatTokenAmount(
                            r.exporterPayout,
                            r.settlementToken
                          )}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#a6998c]">
                        {shortAddress(r.exporterWallet)}
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono-code font-bold">
                      {r.importerDemurrageRebate > 0 ? (
                        <span className="text-[#ff936f]">
                          {formatTokenAmount(
                            r.importerDemurrageRebate,
                            r.settlementToken
                          )}
                        </span>
                      ) : (
                        <span className="text-[#a6998c]">0</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveReceipt(r)}
                        className="rounded-full border border-[#f6c465]/40 bg-[#f6c465]/14 hover:bg-[#f6c465] hover:text-[#1a1210] px-3.5 py-1.5 text-xs font-bold text-[#f6c465] transition-all cursor-pointer"
                      >
                        Inspect Proof
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {activeReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Waybill Settlement Receipt"
          onClick={() => setActiveReceipt(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="cockpit-panel rounded-3xl max-w-2xl w-full p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <CarrierLogo carrier={activeReceipt.carrier} size={24} />
                <div>
                  <div className="font-display text-lg font-bold text-[#fbf6ee]">
                    Waybill Receipt {activeReceipt.receiptId} (
                    {activeReceipt.stageCode})
                  </div>
                  <div className="text-xs text-[#b8ab9e]">
                    {activeReceipt.escrowTitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                aria-label="Close Receipt Modal"
                className="rounded-lg border border-white/15 bg-white/8 p-2 text-[#fbf6ee] hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-black/35 border border-white/12 p-3">
                <div className="text-[#a6998c]">Exporter Payout</div>
                <div className="mt-1 font-mono-code font-bold text-[#38e8c6]">
                  {formatTokenAmount(
                    activeReceipt.exporterPayout,
                    activeReceipt.settlementToken
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/12 p-3">
                <div className="text-[#a6998c]">Demurrage Rebate</div>
                <div className="mt-1 font-mono-code font-bold text-[#ff936f]">
                  {formatTokenAmount(
                    activeReceipt.importerDemurrageRebate,
                    activeReceipt.settlementToken
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/12 p-3">
                <div className="text-[#a6998c]">Waybill Reference</div>
                <div className="mt-1 font-mono-code font-bold text-[#f6c465]">
                  {activeReceipt.waybillRef}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { label: "Official Attestor", value: activeReceipt.attestorAddress },
                { label: "Attestation Hash", value: activeReceipt.attestationHash },
                { label: "Stage Nullifier Hash", value: activeReceipt.nullifierHash },
                { label: "HMAC Receipt Signature", value: activeReceipt.receiptSignature },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-black/40 border border-white/12 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#a6998c]">
                      {item.label}
                    </div>
                    <div className="font-mono-code text-[11px] text-[#fbf6ee] truncate mt-0.5">
                      {item.value}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyVal(item.label, item.value)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-bold text-[#f6c465] hover:bg-white/15 shrink-0 cursor-pointer"
                  >
                    {copiedField === item.label ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-[#38e8c6]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
