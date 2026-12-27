"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileCode2,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Ship,
  Terminal,
} from "lucide-react";
import {
  computeDemurrageSplit,
  formatTokenAmount,
  shortAddress,
  type TradeEscrow,
  type TradeSettlementReceipt,
} from "@/lib/types";
import { buildSandboxTrackingProof } from "@/lib/sampleProof";
import { copyTextSafe } from "@/lib/clipboard";
import { CarrierLogo, TokenLogo } from "@/components/BrandLogos";
import { useTradeSession } from "@/components/SessionProvider";

export default function ShipmentClearanceRoomPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");
  const { session, primusStatus } = useTradeSession();

  const [escrow, setEscrow] = useState<TradeEscrow | null>(null);
  const [receipts, setReceipts] = useState<TradeSettlementReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedStage, setSelectedStage] = useState<0 | 1 | 2>(0);
  const [callerWallet, setCallerWallet] = useState(
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
  );
  const [waybillRef, setWaybillRef] = useState("");
  const [delayHours, setDelayHours] = useState<number>(0);

  const [submitting, setSubmitting] = useState(false);
  const [sdkRunning, setSdkRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err" | "info";
    text: string;
  } | null>(null);
  const [latestReceipt, setLatestReceipt] =
    useState<TradeSettlementReceipt | null>(null);
  const [copiedKey, setCopiedKey] = useState("");

  useEffect(() => {
    if (session?.walletAddress) {
      setCallerWallet(session.walletAddress);
    }
  }, [session?.walletAddress]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setLoadError("");

    fetch(`/api/shipments/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Trade escrow not found.");
        return data;
      })
      .then((data) => {
        if (!active) return;
        const loaded = data.escrow as TradeEscrow;
        setEscrow(loaded);
        setReceipts(Array.isArray(data.receipts) ? data.receipts : []);
        const firstOpen =
          loaded.checkpoints.find((c) => !c.settled)?.index ?? 2;
        setSelectedStage(firstOpen);
        const sample = buildSandboxTrackingProof(loaded, firstOpen);
        setWaybillRef(sample.waybillRef);
        setDelayHours(0);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load shipment."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const pickStage = (idx: 0 | 1 | 2) => {
    setSelectedStage(idx);
    setStatusMsg(null);
    if (escrow) {
      const sample = buildSandboxTrackingProof(escrow, idx);
      setWaybillRef(sample.waybillRef);
      setDelayHours(idx === 2 ? 16 : 0);
    }
  };

  const handleCopy = async (k: string, val: string) => {
    await copyTextSafe(val);
    setCopiedKey(k);
    setTimeout(() => setCopiedKey(""), 1600);
  };

  const submitSettlement = async (opts?: {
    overrideStage?: 0 | 1 | 2;
    overrideWallet?: string;
    overrideWaybill?: string;
    overrideDelay?: number;
  }) => {
    if (!escrow) return;
    setSubmitting(true);
    setStatusMsg(null);

    const stage = opts?.overrideStage ?? selectedStage;
    const wallet = opts?.overrideWallet || callerWallet;
    const wb = opts?.overrideWaybill ?? waybillRef;
    const delay =
      typeof opts?.overrideDelay === "number" ? opts.overrideDelay : delayHours;

    try {
      const res = await fetch(
        `/api/shipments/${encodeURIComponent(escrow.id)}/settle`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stageIndex: stage,
            callerWallet: wallet,
            sandboxProof: {
              waybillRef: wb,
              delayHours: delay,
            },
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "err",
          text: `HTTP ${res.status}: ${data.error || "Verification rejected."}`,
        });
        return;
      }

      setEscrow(data.escrow);
      setLatestReceipt(data.receipt);
      setReceipts((prev) => [data.receipt, ...prev]);
      const r = data.receipt as TradeSettlementReceipt;
      setStatusMsg({
        type: "ok",
        text:
          r.importerDemurrageRebate > 0
            ? `Cleared ${r.stageCode}: Released ${formatTokenAmount(
                r.exporterPayout,
                r.settlementToken
              )} to exporter and rebated ${formatTokenAmount(
                r.importerDemurrageRebate,
                r.settlementToken
              )} late demurrage to importer.`
            : `Cleared ${r.stageCode}: Released full ${formatTokenAmount(
                r.exporterPayout,
                r.settlementToken
              )} with deterministic stage nullifier.`,
      });
    } catch {
      setStatusMsg({
        type: "err",
        text: "Network error while verifying freight checkpoint.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const runLivePrimus = async () => {
    if (!escrow) return;
    setStatusMsg(null);
    if (!primusStatus.configured) {
      setStatusMsg({
        type: "info",
        text: "Local Dev Preview is active. Live Primus Browser SDK signing unlocks once your Primus App ID and Secret Key are configured. Click Verify & Settle Checkpoint right beside this button to test end to end clearance now.",
      });
      return;
    }

    setSdkRunning(true);
    try {
      const { PrimusZKTLS } = await import("@primuslabs/zktls-js-sdk");
      const primus = new PrimusZKTLS();
      await primus.init(primusStatus.appId);

      const req = primus.generateRequestParams(
        primusStatus.templateId,
        callerWallet
      );
      req.setAttMode({ algorithmType: "proxytls" });
      req.setAttConditions([
        [
          {
            field: escrow.jsonPath,
            op: "=",
            value: escrow.checkpoints[selectedStage].requiredEvent,
          },
        ],
      ]);
      req.setAdditionParams(
        JSON.stringify({
          escrowId: escrow.id,
          stageIndex: selectedStage,
          carrier: escrow.carrier,
        })
      );

      const signRes = await fetch("/api/primus/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signParams: req.toJsonString() }),
      });
      const signData = await signRes.json();
      if (!signRes.ok) throw new Error(signData.error || "Signing failed.");

      const attestation = await primus.startAttestation(
        signData.signResult || signData.signParams
      );
      const settleRes = await fetch(
        `/api/shipments/${encodeURIComponent(escrow.id)}/settle`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stageIndex: selectedStage,
            callerWallet,
            attestation,
          }),
        }
      );
      const settleData = await settleRes.json();
      if (!settleRes.ok) {
        throw new Error(settleData.error || "Attestation rejected.");
      }
      setEscrow(settleData.escrow);
      setLatestReceipt(settleData.receipt);
      setReceipts((prev) => [settleData.receipt, ...prev]);
      setStatusMsg({
        type: "ok",
        text: `Live Primus zkTLS waybill attestation verified and ${settleData.receipt.stageCode} settled.`,
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      const friendly = /extension|not installed|timeout|closed|cancel/i.test(
        rawMsg
      )
        ? "Primus browser extension was not detected or was closed. Install the Primus extension for live TLS proofs, or click Verify & Settle Checkpoint right beside this button to test full verification now."
        : rawMsg ||
          "Primus browser extension attestation was unavailable. Use Verify & Settle Checkpoint to test verification.";
      setStatusMsg({ type: "info", text: friendly });
    } finally {
      setSdkRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="trade-card rounded-3xl p-8 h-96 animate-pulse" />
      </div>
    );
  }

  if (loadError || !escrow) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#fbf6ee]">
          {loadError || "Trade Escrow Not Found"}
        </h1>
        <Link
          href="/shipments"
          className="inline-flex items-center gap-2 rounded-full bg-[#f6c465] px-5 py-2.5 text-sm font-extrabold text-[#1a1210]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shipments</span>
        </Link>
      </div>
    );
  }

  const activeCp = escrow.checkpoints[selectedStage];
  const liveSplit = computeDemurrageSplit({
    stageIndex: selectedStage,
    stageAmount: activeCp.payoutAmount,
    delayHours,
    graceDelayHours: escrow.graceDelayHours,
    hourlyDemurrageRate: escrow.hourlyDemurrageRate,
    maxDemurrageCap: escrow.maxDemurrageCap,
  });

  const payloadPreview = {
    recipient: callerWallet,
    request: { url: escrow.trackingEndpoint, method: "GET" },
    reponseResolve: [
      {
        keyName: "clearanceStatus",
        parseType: "json",
        parsePath: escrow.jsonPath,
      },
    ],
    data: {
      waybillRef,
      stageCode: activeCp.code,
      clearanceStatus: activeCp.requiredEvent,
      delayHours,
    },
    attestor: primusStatus.attestorAddress,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/shipments"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#dfd5c9] hover:text-[#f6c465]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Shipments &amp; Letters of Credit</span>
        </Link>

        <Link
          href="/vault"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#f6c465]/30 bg-white/[0.06] px-4 py-2 text-xs font-bold text-[#fbf6ee] hover:border-[#f6c465]"
        >
          <FileCode2 className="h-3.5 w-3.5 text-[#f6c465]" />
          <span>Encode Base Calldata</span>
        </Link>
      </div>

      {/* Header Trade Summary */}
      <div className="cockpit-panel rounded-3xl p-6 sm:p-7 space-y-6 animate-reveal">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <CarrierLogo carrier={escrow.carrier} size={30} />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#f6c465]/18 border border-[#f6c465]/40 text-[#f6c465]">
                  {escrow.id}
                </span>
                <span className="text-xs font-semibold text-[#dfd5c9]">
                  {escrow.carrierName}
                </span>
                <span className="text-xs text-[#86796e]">|</span>
                <span className="text-xs font-bold text-[#38e8c6] inline-flex items-center gap-1">
                  <Ship className="h-3.5 w-3.5" />
                  <span>
                    {escrow.originPort} to {escrow.destinationPort}
                  </span>
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#fbf6ee]">
                {escrow.title}
              </h1>
              <p className="text-sm text-[#dfd5c9] max-w-3xl leading-relaxed">
                {escrow.summary}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-2xl border border-[#f6c465]/30 bg-[#f6c465]/12 px-4 py-3">
              <div className="text-[11px] font-semibold text-[#f6c465]">
                Total LC Capital
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-display text-xl font-extrabold text-[#fbf6ee]">
                <TokenLogo token={escrow.settlementToken} size={18} />
                <span>
                  {formatTokenAmount(escrow.totalValue, escrow.settlementToken)}
                </span>
              </div>
            </div>
            <div className="rounded-2xl border border-[#38e8c6]/35 bg-[#38e8c6]/12 px-4 py-3">
              <div className="text-[11px] font-semibold text-[#6ff5db]">
                Cleared to Date
              </div>
              <div className="mt-1 font-display text-xl font-extrabold text-[#38e8c6]">
                {formatTokenAmount(escrow.settledValue, escrow.settlementToken)}
              </div>
            </div>
          </div>
        </div>

        {/* Horizontal 3-Stage Intermodal Stepper */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-4 border-t border-white/10">
          {escrow.checkpoints.map((cp) => {
            const active = selectedStage === cp.index;
            return (
              <button
                key={cp.code}
                type="button"
                onClick={() => pickStage(cp.index)}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer space-y-2 ${
                  active
                    ? "border-[#f6c465] bg-[#f6c465]/16"
                    : cp.settled
                    ? "border-[#38e8c6]/40 bg-[#38e8c6]/12 hover:bg-[#38e8c6]/18"
                    : "border-white/12 bg-white/[0.04] hover:bg-white/[0.08]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono-code text-xs font-bold ${
                      cp.settled
                        ? "bg-[#38e8c6]/25 text-[#6ff5db]"
                        : active
                        ? "bg-[#ff7849] text-[#1a1210]"
                        : "bg-white/10 text-[#fbf6ee]"
                    }`}
                  >
                    {cp.code}
                  </span>
                  <span className="font-mono-code text-xs font-bold text-[#f6c465]">
                    {formatTokenAmount(cp.payoutAmount, escrow.settlementToken)}
                  </span>
                </div>
                <div className="font-display text-sm font-bold text-[#fbf6ee]">
                  {cp.label}
                </div>
                <div className="text-[11px] font-mono-code text-[#c7bbb0]">
                  {cp.settled
                    ? `Cleared (${cp.waybillRef})`
                    : `Required: ${cp.requiredEvent.replace(/_/g, " ")}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Clearance Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="trade-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-lg font-extrabold text-[#fbf6ee]">
              Counterparty &amp; Demurrage Terms
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl bg-black/30 border border-white/10 p-3">
                <div className="text-[#b8ab9e] font-semibold">Importer (LC Issuer)</div>
                <div className="font-bold text-[#fbf6ee] mt-0.5">
                  {escrow.importerName}
                </div>
                <div className="font-mono-code text-[11px] text-[#a6998c]">
                  {shortAddress(escrow.importerWallet)}
                </div>
              </div>
              <div className="rounded-xl bg-black/30 border border-white/10 p-3">
                <div className="text-[#b8ab9e] font-semibold">Exporter (Beneficiary)</div>
                <div className="font-bold text-[#fbf6ee] mt-0.5">
                  {escrow.exporterName}
                </div>
                <div className="font-mono-code text-[11px] text-[#a6998c]">
                  {shortAddress(escrow.exporterWallet)}
                </div>
              </div>
              <div className="rounded-xl bg-black/30 border border-white/10 p-3 flex items-center justify-between">
                <span className="text-[#b8ab9e] font-semibold">
                  Stage 3 Grace / Hourly Rate
                </span>
                <span className="font-mono-code font-bold text-[#ff936f]">
                  {escrow.graceDelayHours}h |{" "}
                  {formatTokenAmount(
                    escrow.hourlyDemurrageRate,
                    escrow.settlementToken
                  )}
                  /hr
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[#f6c465]/28 bg-black/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#f6c465]">
                <Scale className="h-4 w-4" />
                <span>Atomic Settlement Preview ({activeCp.code})</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-[#38e8c6]/10 border border-[#38e8c6]/25 p-3">
                  <div className="text-[11px] text-[#6ff5db]">Exporter Receives</div>
                  <div className="font-mono-code font-bold text-sm text-[#fbf6ee] mt-1">
                    {formatTokenAmount(
                      liveSplit.exporterPayout,
                      escrow.settlementToken
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-[#ff7849]/12 border border-[#ff7849]/30 p-3">
                  <div className="text-[11px] text-[#ffc2ad]">Importer Rebate</div>
                  <div className="font-mono-code font-bold text-sm text-[#ff936f] mt-1">
                    {formatTokenAmount(
                      liveSplit.importerDemurrageRebate,
                      escrow.settlementToken
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {receipts.length > 0 && (
            <div className="trade-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold text-[#fbf6ee]">
                  Cleared Receipts ({escrow.id})
                </h3>
                <Link
                  href="/ledger"
                  className="text-xs font-bold text-[#f6c465] hover:underline"
                >
                  Open Customs Ledger
                </Link>
              </div>
              <div className="space-y-2">
                {receipts.map((r) => (
                  <div
                    key={r.receiptId}
                    className="rounded-xl bg-black/30 border border-white/10 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="font-mono-code text-[#f6c465]">
                        {r.receiptId} ({r.stageCode})
                      </span>
                      <span className="font-mono-code text-[#38e8c6]">
                        {formatTokenAmount(r.exporterPayout, r.settlementToken)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-code text-[#b8ab9e]">
                      Waybill: {r.waybillRef}
                      {r.importerDemurrageRebate > 0
                        ? ` | Rebate ${formatTokenAmount(
                            r.importerDemurrageRebate,
                            r.settlementToken
                          )}`
                        : " | On Time"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Primus zkTLS Verification Room */}
        <div className="lg:col-span-7 trade-card rounded-3xl p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#fbf6ee]">
                Primus zkTLS Waybill Verifier ({activeCp.code})
              </h2>
              <p className="text-xs text-[#b8ab9e] mt-0.5">
                Attest official carrier status telemetry over HTTPS without revealing commercial invoices.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f6c465]/15 border border-[#f6c465]/35 px-3 py-1 text-xs font-mono-code font-bold text-[#f6c465]">
              <Lock className="h-3.5 w-3.5" />
              <span>
                {formatTokenAmount(activeCp.payoutAmount, escrow.settlementToken)}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="callerWallet" className="block text-xs font-bold text-[#dfd5c9]">
                Claiming Exporter Wallet
              </label>
              <input
                id="callerWallet"
                type="text"
                value={callerWallet}
                onChange={(e) => setCallerWallet(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="waybillInput" className="block text-xs font-bold text-[#dfd5c9]">
                Official Carrier Waybill Ref
              </label>
              <input
                id="waybillInput"
                type="text"
                value={waybillRef}
                onChange={(e) => setWaybillRef(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="delayHrsInput" className="block text-xs font-bold text-[#dfd5c9]">
                Arrival Delay Hours (Grace {escrow.graceDelayHours}h)
              </label>
              <input
                id="delayHrsInput"
                type="number"
                min={0}
                max={240}
                value={delayHours}
                onChange={(e) => setDelayHours(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-mono-code text-[#fbf6ee]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={runLivePrimus}
              disabled={sdkRunning || activeCp.settled}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 px-4 py-3.5 text-xs sm:text-sm font-extrabold text-[#1a1210] transition-all disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {sdkRunning
                  ? "Running Primus TLS..."
                  : primusStatus.configured
                  ? `Verify Live Primus zkTLS (${activeCp.code})`
                  : `Primus Browser SDK (${activeCp.code})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => submitSettlement()}
              disabled={submitting || activeCp.settled}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#38e8c6]/45 bg-[#38e8c6]/16 hover:bg-[#38e8c6]/26 px-4 py-3.5 text-xs sm:text-sm font-bold text-[#6ff5db] transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {submitting
                  ? "Settling Checkpoint..."
                  : activeCp.settled
                  ? `${activeCp.code} Already Settled`
                  : `Verify & Settle ${activeCp.code} Proof`}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitSettlement({ overrideStage: 2 })}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ff7849]/40 bg-[#ff7849]/14 px-3.5 py-2 text-xs font-bold text-[#ffc2ad] hover:bg-[#ff7849]/24 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-[#ff936f]" />
              <span>Test Sequential Gate (422)</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                submitSettlement({ overrideWallet: escrow.importerWallet })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f6c465]/40 bg-[#f6c465]/12 px-3.5 py-2 text-xs font-bold text-[#f6c465] hover:bg-[#f6c465]/22 cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Test Importer Self Settle (403)</span>
            </button>
          </div>

          {statusMsg && (
            <div
              className={`rounded-2xl border px-4 py-3.5 text-xs font-bold flex items-start gap-2.5 ${
                statusMsg.type === "ok"
                  ? "border-[#38e8c6]/40 bg-[#38e8c6]/14 text-[#6ff5db]"
                  : statusMsg.type === "info"
                  ? "border-[#f6c465]/40 bg-[#f6c465]/14 text-[#f6c465]"
                  : "border-[#ff7849]/45 bg-[#ff7849]/16 text-[#ffc2ad]"
              }`}
            >
              {statusMsg.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 text-[#38e8c6] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{statusMsg.text}</span>
            </div>
          )}

          {latestReceipt && (
            <div className="rounded-2xl border border-[#38e8c6]/35 bg-[#38e8c6]/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#6ff5db]">
                  Signed Bill of Lading Receipt ({latestReceipt.receiptId})
                </span>
                <Link
                  href="/ledger"
                  className="text-[#f6c465] hover:underline"
                >
                  Open Customs Ledger
                </Link>
              </div>
              <div className="font-mono-code text-[11px] text-[#dfd5c9] truncate">
                Nullifier: {latestReceipt.nullifierHash}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/12 bg-black/45 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-[#f6c465]">
                <Terminal className="h-3.5 w-3.5" />
                <span>Primus zkTLS Carrier Proof Payload</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy("payload", JSON.stringify(payloadPreview, null, 2))
                }
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#38e8c6] hover:underline cursor-pointer"
              >
                <Copy className="h-3 w-3" />
                <span>{copiedKey === "payload" ? "Copied" : "Copy JSON"}</span>
              </button>
            </div>
            <pre className="font-mono-code text-[11px] text-[#dfd5c9] overflow-x-auto leading-relaxed">
              {JSON.stringify(payloadPreview, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
