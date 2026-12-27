"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Lock, Scale, ShieldCheck } from "lucide-react";
import {
  CARRIER_LIST,
  CARRIERS,
  VALID_TOKENS,
  formatTokenAmount,
  isValidCarrier,
  isValidToken,
  type CarrierId,
  type SettlementToken,
} from "@/lib/types";
import { CarrierLogo, TokenLogo } from "@/components/BrandLogos";
import { useTradeSession } from "@/components/SessionProvider";

function OpenLcInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const { session } = useTradeSession();

  const rawCarrier = sp.get("carrier");
  const initCarrier: CarrierId = isValidCarrier(rawCarrier)
    ? rawCarrier
    : "maersk";
  const rawTok = sp.get("token");
  const initTok: SettlementToken = isValidToken(rawTok) ? rawTok : "USDC";

  const [carrier, setCarrier] = useState<CarrierId>(initCarrier);
  const [settlementToken, setSettlementToken] =
    useState<SettlementToken>(initTok);
  const [title, setTitle] = useState(
    `${CARRIERS[initCarrier].defaultOrigin} to ${CARRIERS[initCarrier].defaultDestination} LC`
  );
  const [cargoCategory, setCargoCategory] = useState(
    "Precision Industrial Equipment"
  );
  const [originPort, setOriginPort] = useState(
    CARRIERS[initCarrier].defaultOrigin
  );
  const [destinationPort, setDestinationPort] = useState(
    CARRIERS[initCarrier].defaultDestination
  );
  const [importerName, setImporterName] = useState("Rotterdam Industrial BV");
  const [importerWallet, setImporterWallet] = useState(
    "0x81C4d2a19e63B7f052A18D94C3e7b5a201F49a11"
  );
  const [exporterName, setExporterName] = useState(
    session?.companyName || "Pearl Delta Photonics Ltd"
  );
  const [exporterWallet, setExporterWallet] = useState(
    session?.walletAddress || "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
  );
  const [summary, setSummary] = useState(
    "Three checkpoint cross border Letter of Credit settled through official carrier TLS verification with atomic late demurrage rebate protection."
  );

  const [s1Label, setS1Label] = useState("Origin Vessel Loaded");
  const [s1Amt, setS1Amt] = useState(initTok === "ETH" ? 4 : 15000);
  const [s2Label, setS2Label] = useState("Destination Customs Cleared");
  const [s2Amt, setS2Amt] = useState(initTok === "ETH" ? 5.6 : 21000);
  const [s3Label, setS3Label] = useState("Final Warehouse POD");
  const [s3Amt, setS3Amt] = useState(initTok === "ETH" ? 6.4 : 24000);

  const [graceDelayHours, setGraceDelayHours] = useState(12);
  const [hourlyDemurrageRate, setHourlyDemurrageRate] = useState(
    initTok === "ETH" ? 0.15 : 250
  );
  const [maxDemurrageCap, setMaxDemurrageCap] = useState(
    initTok === "ETH" ? 2.4 : 6000
  );
  const [durationDays, setDurationDays] = useState(30);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleCarrier = (next: CarrierId) => {
    setCarrier(next);
    const meta = CARRIERS[next];
    setOriginPort(meta.defaultOrigin);
    setDestinationPort(meta.defaultDestination);
    setTitle(`${meta.defaultOrigin} to ${meta.defaultDestination} LC`);
  };

  const handleToken = (nextTok: SettlementToken) => {
    if (nextTok === settlementToken) return;
    if (nextTok === "ETH") {
      setS1Amt(4);
      setS2Amt(5.6);
      setS3Amt(6.4);
      setHourlyDemurrageRate(0.15);
      setMaxDemurrageCap(2.4);
    } else if (settlementToken === "ETH") {
      setS1Amt(15000);
      setS2Amt(21000);
      setS3Amt(24000);
      setHourlyDemurrageRate(250);
      setMaxDemurrageCap(6000);
    }
    setSettlementToken(nextTok);
  };

  const totalValue = useMemo(
    () =>
      Number(((Number(s1Amt) || 0) + (Number(s2Amt) || 0) + (Number(s3Amt) || 0)).toFixed(4)),
    [s1Amt, s2Amt, s3Amt]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carrier,
          cargoCategory,
          originPort,
          destinationPort,
          importerName,
          importerWallet,
          exporterName,
          exporterWallet,
          title,
          summary,
          settlementToken,
          graceDelayHours,
          hourlyDemurrageRate,
          maxDemurrageCap,
          durationDays,
          checkpoints: [
            { label: s1Label, payoutAmount: s1Amt },
            { label: s2Label, payoutAmount: s2Amt },
            { label: s3Label, payoutAmount: s3Amt },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to fund Letter of Credit.");
        return;
      }
      router.push(`/shipments/${data.escrow.id}`);
    } catch {
      setError("Network error while opening Letter of Credit.");
    } finally {
      setSubmitting(false);
    }
  };

  const meta = CARRIERS[carrier];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="space-y-2 animate-reveal">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#f6c465]/35 bg-[#f6c465]/12 px-3.5 py-1 text-xs font-bold text-[#f6c465]">
          <Lock className="h-3.5 w-3.5 text-[#ff7849]" />
          <span>Letter of Credit Issuance Studio</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#fbf6ee]">
          Open Programmable Trade Escrow
        </h1>
        <p className="text-sm sm:text-base text-[#dfd5c9] max-w-2xl">
          Lock ERC20 trade settlement funds on Base across three sequential freight checkpoints with deterministic late delivery demurrage splits.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-8 trade-card rounded-3xl p-6 sm:p-7 space-y-6">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#b8ab9e]">
              1. Global Freight Carrier
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CARRIER_LIST.map((c) => {
                const active = c.id === carrier;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCarrier(c.id)}
                    className={`flex items-center gap-2.5 rounded-xl p-3 border text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#f6c465] bg-[#f6c465]/16 text-[#fbf6ee]"
                        : "border-white/12 bg-black/25 text-[#dfd5c9] hover:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white p-1 shrink-0">
                      <img
                        src={c.logo}
                        alt={c.shortName}
                        width={18}
                        height={18}
                        className="h-4 w-4 object-contain"
                      />
                    </span>
                    <span className="text-xs font-bold truncate">
                      {c.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="lcTitle" className="block text-xs font-bold text-[#dfd5c9]">
                Letter of Credit Title
              </label>
              <input
                id="lcTitle"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-[#fbf6ee] focus:border-[#f6c465] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="originPort" className="block text-xs font-bold text-[#dfd5c9]">
                Origin Port or Hub
              </label>
              <input
                id="originPort"
                type="text"
                value={originPort}
                onChange={(e) => setOriginPort(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="destPort" className="block text-xs font-bold text-[#dfd5c9]">
                Destination Port or Hub
              </label>
              <input
                id="destPort"
                type="text"
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="impName" className="block text-xs font-bold text-[#dfd5c9]">
                Importer Entity
              </label>
              <input
                id="impName"
                type="text"
                value={importerName}
                onChange={(e) => setImporterName(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="impWallet" className="block text-xs font-bold text-[#dfd5c9]">
                Importer EVM Wallet
              </label>
              <input
                id="impWallet"
                type="text"
                value={importerWallet}
                onChange={(e) => setImporterWallet(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs font-mono-code text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="expName" className="block text-xs font-bold text-[#dfd5c9]">
                Exporter Entity
              </label>
              <input
                id="expName"
                type="text"
                value={exporterName}
                onChange={(e) => setExporterName(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="expWallet" className="block text-xs font-bold text-[#dfd5c9]">
                Exporter EVM Wallet
              </label>
              <input
                id="expWallet"
                type="text"
                value={exporterWallet}
                onChange={(e) => setExporterWallet(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs font-mono-code text-[#fbf6ee]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-bold text-[#dfd5c9]">
                Settlement Asset
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {VALID_TOKENS.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => handleToken(tok)}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold border cursor-pointer ${
                      settlementToken === tok
                        ? "bg-[#f6c465] text-[#1a1210] border-[#f6c465]"
                        : "bg-black/30 text-[#dfd5c9] border-white/15"
                    }`}
                  >
                    <TokenLogo token={tok} size={14} />
                    <span>{tok}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="graceHrs" className="block text-xs font-bold text-[#dfd5c9]">
                Grace (Hrs)
              </label>
              <input
                id="graceHrs"
                type="number"
                min={0}
                value={graceDelayHours}
                onChange={(e) => setGraceDelayHours(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="demRate" className="block text-xs font-bold text-[#dfd5c9]">
                Rate / Hr ({settlementToken})
              </label>
              <input
                id="demRate"
                type="number"
                min={0}
                step={settlementToken === "ETH" ? "0.05" : "10"}
                value={hourlyDemurrageRate}
                onChange={(e) => setHourlyDemurrageRate(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-white/10">
            <label className="text-xs font-bold uppercase tracking-wider text-[#b8ab9e] flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-[#ff7849]" />
              <span>2. Sequential Checkpoint Allocations</span>
            </label>

            {[
              { code: "S1", label: s1Label, setLabel: setS1Label, amt: s1Amt, setAmt: setS1Amt },
              { code: "S2", label: s2Label, setLabel: setS2Label, amt: s2Amt, setAmt: setS2Amt },
              { code: "S3", label: s3Label, setLabel: setS3Label, amt: s3Amt, setAmt: setS3Amt },
            ].map((row) => (
              <div
                key={row.code}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-2xl border border-white/12 bg-black/25 p-3.5 items-center"
              >
                <div className="sm:col-span-7 space-y-1">
                  <div className="text-[11px] font-mono-code font-bold text-[#f6c465]">
                    {row.code} Checkpoint Milestone
                  </div>
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => row.setLabel(e.target.value)}
                    required
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-[#fbf6ee]"
                  />
                </div>
                <div className="sm:col-span-5 space-y-1">
                  <div className="text-[11px] text-[#b8ab9e] font-semibold">
                    Release ({settlementToken})
                  </div>
                  <input
                    type="number"
                    min={0.1}
                    step={settlementToken === "ETH" ? "0.1" : "100"}
                    value={row.amt}
                    onChange={(e) => row.setAmt(Number(e.target.value))}
                    required
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs font-mono-code text-[#fbf6ee]"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="capInput" className="block text-xs font-bold text-[#dfd5c9]">
                Demurrage Cap ({settlementToken})
              </label>
              <input
                id="capInput"
                type="number"
                min={0}
                step={settlementToken === "ETH" ? "0.1" : "100"}
                value={maxDemurrageCap}
                onChange={(e) => setMaxDemurrageCap(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="catInput" className="block text-xs font-bold text-[#dfd5c9]">
                Cargo Category
              </label>
              <input
                id="catInput"
                type="text"
                value={cargoCategory}
                onChange={(e) => setCargoCategory(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="daysInput" className="block text-xs font-bold text-[#dfd5c9]">
                Expiry (Days)
              </label>
              <input
                id="daysInput"
                type="number"
                min={7}
                max={120}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lcSummary" className="block text-xs font-bold text-[#dfd5c9]">
              Trade Summary
            </label>
            <textarea
              id="lcSummary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-[#fbf6ee]"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[#ff7849]/45 bg-[#ff7849]/15 px-4 py-3 text-xs font-bold text-[#ffc2ad]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 py-3.5 text-sm font-extrabold text-[#1a1210] transition-all disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Locking Letter of Credit..."
              : `Lock ${formatTokenAmount(totalValue, settlementToken)} Trade Escrow`}
          </button>
        </div>

        {/* Sticky Cockpit Preview */}
        <div className="lg:col-span-4 cockpit-panel rounded-3xl p-6 space-y-5 sticky top-24">
          <div className="flex items-center gap-3">
            <CarrierLogo carrier={carrier} size={24} />
            <div className="min-w-0">
              <div className="font-display text-base font-bold text-[#fbf6ee] truncate">
                {meta.name}
              </div>
              <div className="text-xs text-[#b8ab9e] truncate">
                {meta.corridorType}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#f6c465]/35 bg-[#f6c465]/12 p-4 space-y-1">
            <div className="text-xs font-semibold text-[#f6c465]">
              Total Locked LC Value
            </div>
            <div className="flex items-center gap-2 font-display text-2xl font-extrabold text-[#fbf6ee]">
              <TokenLogo token={settlementToken} size={22} />
              <span>{formatTokenAmount(totalValue, settlementToken)}</span>
            </div>
            <div className="text-[11px] text-[#dfd5c9]">
              Base ERC20 Escrow ({durationDays} Day Horizon)
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-black/30 p-4 space-y-2 text-xs">
            <div className="font-semibold text-[#b8ab9e]">
              Carrier TLS Tracking Endpoint
            </div>
            <div className="font-mono-code text-[10.5px] text-[#f6c465] break-words leading-relaxed">
              {meta.trackingHost}
            </div>
            <div className="pt-1 font-semibold text-[#b8ab9e]">
              JSON Status Field Path
            </div>
            <div className="font-mono-code text-[10.5px] text-[#38e8c6] break-words">
              {meta.defaultJsonPath}
            </div>
          </div>

          <div className="space-y-2 text-xs text-[#dfd5c9]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#38e8c6] shrink-0" />
              <span>Sequential S1 to S2 to S3 clearance enforced</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#f6c465] shrink-0" />
              <span>Importer self settlement blocked automatically</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function OpenLcPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-[#b8ab9e]">
          Loading Letter of Credit studio...
        </div>
      }
    >
      <OpenLcInner />
    </Suspense>
  );
}
