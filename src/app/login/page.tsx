"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  useTradeSession,
  type WalletBrand,
} from "@/components/SessionProvider";
import { WalletLogo } from "@/components/BrandLogos";

const WALLETS: Array<{ id: WalletBrand; name: string; hint: string }> = [
  { id: "metamask", name: "MetaMask", hint: "Browser & mobile EVM" },
  { id: "rabby", name: "Rabby Wallet", hint: "Multi chain EVM wallet" },
  { id: "okx", name: "OKX Wallet", hint: "Unified Base & EVM" },
  { id: "coinbase", name: "Coinbase Wallet", hint: "Native Base smart wallet" },
];

export default function LoginPage() {
  const { session, connectDesk, disconnectDesk } = useTradeSession();

  const [walletBrand, setWalletBrand] = useState<WalletBrand>(
    session?.walletBrand || "metamask"
  );
  const [role, setRole] = useState<"exporter" | "importer">(
    session?.role || "exporter"
  );
  const [companyName, setCompanyName] = useState<string>(
    session?.companyName || "Pearl Delta Photonics Ltd"
  );
  const [customWallet, setCustomWallet] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const next = await connectDesk({
        walletBrand,
        companyName,
        role,
        customWallet,
      });
      setNotice(
        `Trade desk connected for ${next.companyName} (${next.walletAddress.slice(0, 6)}...${next.walletAddress.slice(-4)}).`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 animate-reveal">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#f6c465]/35 bg-[#f6c465]/12 px-3.5 py-1 text-xs font-bold text-[#f6c465]">
          <Wallet className="h-3.5 w-3.5 text-[#ff7849]" />
          <span>Base EVM Trade Settlement Identity</span>
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#fbf6ee]">
          Connect Your Trade Desk
        </h1>
        <p className="text-sm sm:text-base text-[#dfd5c9] max-w-2xl">
          Link your EVM wallet to lock cross border Letters of Credit as an importer or submit Primus zkTLS waybill proofs as an exporter.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleConnect}
          className="lg:col-span-7 trade-card rounded-3xl p-6 sm:p-7 space-y-6"
        >
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#b8ab9e]">
              1. Select Wallet Provider
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WALLETS.map((w) => {
                const active = walletBrand === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWalletBrand(w.id)}
                    className={`flex items-center gap-3.5 rounded-2xl p-4 border text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#f6c465] bg-[#f6c465]/14 shadow-sm"
                        : "border-white/12 bg-black/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 border border-white/20 shrink-0">
                      <WalletLogo brand={w.id} size={24} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#fbf6ee]">
                        {w.name}
                      </div>
                      <div className="text-[11px] text-[#b8ab9e]">{w.hint}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#b8ab9e]">
              2. Counterparty Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("exporter")}
                className={`rounded-2xl p-4 border text-left transition-all cursor-pointer ${
                  role === "exporter"
                    ? "border-[#38e8c6]/60 bg-[#38e8c6]/14"
                    : "border-white/12 bg-black/25 hover:bg-white/[0.06]"
                }`}
              >
                <div className="font-display text-sm font-bold text-[#fbf6ee]">
                  Exporter / Carrier Desk
                </div>
                <p className="text-xs text-[#c7bbb0] mt-1">
                  Submit Primus zkTLS port &amp; customs proofs to unlock milestone payouts.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole("importer")}
                className={`rounded-2xl p-4 border text-left transition-all cursor-pointer ${
                  role === "importer"
                    ? "border-[#ff7849]/60 bg-[#ff7849]/14"
                    : "border-white/12 bg-black/25 hover:bg-white/[0.06]"
                }`}
              >
                <div className="font-display text-sm font-bold text-[#fbf6ee]">
                  Importer / LC Issuer
                </div>
                <p className="text-xs text-[#c7bbb0] mt-1">
                  Lock ERC20 Letter of Credit collateral and demurrage rules on Base.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="companyInput"
                className="block text-xs font-bold text-[#dfd5c9]"
              >
                Trading Entity Name
              </label>
              <div className="relative">
                <Building2 className="h-4 w-4 text-[#a6998c] absolute left-3.5 top-3.5" />
                <input
                  id="companyInput"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/15 bg-black/35 pl-10 pr-4 py-2.5 text-sm text-[#fbf6ee] focus:border-[#f6c465] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="customWalletInput"
                className="block text-xs font-bold text-[#dfd5c9]"
              >
                Custom EVM Address (Optional)
              </label>
              <input
                id="customWalletInput"
                type="text"
                value={customWallet}
                onChange={(e) => setCustomWallet(e.target.value)}
                placeholder="0x... (optional)"
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm font-mono-code text-[#fbf6ee] placeholder:text-[#86796e] focus:border-[#f6c465] focus:outline-none"
              />
            </div>
          </div>

          {notice && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#38e8c6]/40 bg-[#38e8c6]/14 px-4 py-3 text-xs font-bold text-[#6ff5db]">
              <CheckCircle2 className="h-4 w-4 text-[#38e8c6] shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-gradient-to-r from-[#ff7849] to-[#f6c465] hover:brightness-110 py-3.5 text-sm font-extrabold text-[#1a1210] transition-all disabled:opacity-60 cursor-pointer"
          >
            {busy ? "Connecting Wallet..." : "Activate Trade Session"}
          </button>
        </form>

        <div className="lg:col-span-5 cockpit-panel rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#fbf6ee]">
              Active Session
            </h2>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                session
                  ? "bg-[#38e8c6]/18 border-[#38e8c6]/40 text-[#6ff5db]"
                  : "bg-white/8 border-white/15 text-[#c7bbb0]"
              }`}
            >
              {session ? "Connected" : "Not Connected"}
            </span>
          </div>

          {session ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/12 bg-black/30 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1.5">
                    <WalletLogo brand={session.walletBrand} size={22} />
                  </span>
                  <div>
                    <div className="font-display text-sm font-bold text-[#fbf6ee]">
                      {session.companyName}
                    </div>
                    <div className="text-xs text-[#f6c465] capitalize">
                      {session.role} Desk
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/10">
                  <div className="text-[11px] text-[#a6998c]">
                    Settlement Wallet
                  </div>
                  <div className="font-mono-code text-xs text-[#fbf6ee] break-all mt-0.5">
                    {session.walletAddress}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <Link
                  href="/shipments"
                  className="flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/12 px-4 py-3 text-xs font-bold text-[#fbf6ee]"
                >
                  <span>Inspect Active Shipments</span>
                  <ArrowRight className="h-4 w-4 text-[#f6c465]" />
                </Link>
                <Link
                  href="/open-lc"
                  className="flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/12 px-4 py-3 text-xs font-bold text-[#fbf6ee]"
                >
                  <span>Open New Letter of Credit</span>
                  <ArrowRight className="h-4 w-4 text-[#ff936f]" />
                </Link>
              </div>

              <button
                type="button"
                onClick={disconnectDesk}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#ff7849]/45 bg-[#ff7849]/16 py-2.5 text-xs font-bold text-[#ffc2ad] hover:bg-[#ff7849]/28 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Disconnect Session</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/12 bg-black/30 p-5 space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#f6c465]/15 text-[#f6c465]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <p className="text-xs text-[#dfd5c9] leading-relaxed">
                Connect MetaMask, Rabby, OKX, or Coinbase Wallet on the left to bind your Base settlement wallet for Letter of Credit funding and Primus zkTLS waybill proofs.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
