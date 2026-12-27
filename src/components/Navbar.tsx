"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShieldCheck, Wallet, X } from "lucide-react";
import { BerthClearLogo, WalletLogo } from "./BrandLogos";
import { useTradeSession } from "./SessionProvider";
import { shortAddress } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Trade Desk" },
  { href: "/shipments", label: "Shipments" },
  { href: "/open-lc", label: "Open LC" },
  { href: "/ledger", label: "Customs Ledger" },
  { href: "/vault", label: "Escrow Vault" },
];

export function Navbar() {
  const pathname = usePathname();
  const { session, primusStatus } = useTradeSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#f6c465]/16 bg-[#1a1313]/82 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <BerthClearLogo size={36} />
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#fbf6ee] group-hover:text-[#f6c465] transition-colors">
              BerthClear
            </span>
            <span className="text-[11px] font-semibold text-[#b8ab9e] tracking-wide">
              Trade &amp; Freight Escrow
            </span>
          </div>
        </Link>

        {/* Centered Pill Navigation */}
        <nav className="hidden md:flex items-center gap-1 rounded-full border border-[#f6c465]/22 bg-black/30 px-1.5 py-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#ff7849] to-[#f6c465] text-[#1a1210] shadow-sm"
                    : "text-[#dfd5c9] hover:text-[#fbf6ee] hover:bg-white/[0.07]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={`hidden sm:inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold border ${
              primusStatus.configured
                ? "bg-[#38e8c6]/14 border-[#38e8c6]/38 text-[#6ff5db]"
                : "bg-[#f6c465]/14 border-[#f6c465]/35 text-[#f6c465]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full animate-buoy ${
                primusStatus.configured ? "bg-[#38e8c6]" : "bg-[#f6c465]"
              }`}
            />
            <span>
              {primusStatus.configured
                ? "Primus zkTLS Live"
                : "Local Dev Preview"}
            </span>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all border border-[#f6c465]/40 bg-gradient-to-r from-[#ff7849]/25 to-[#f6c465]/22 text-[#fbf6ee] hover:border-[#f6c465] hover:from-[#ff7849]/40 hover:to-[#f6c465]/35"
          >
            {session ? (
              <>
                <WalletLogo brand={session.walletBrand} size={16} />
                <span className="font-mono-code">
                  {shortAddress(session.walletAddress)}
                </span>
              </>
            ) : (
              <>
                <Wallet className="h-3.5 w-3.5 text-[#f6c465]" />
                <span>Connect Desk</span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden inline-flex items-center justify-center rounded-xl border border-[#f6c465]/25 bg-white/[0.06] p-2 text-[#fbf6ee]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#f6c465]/15 bg-[#1b1414]/96 px-4 py-4 space-y-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#38e8c6]/12 border border-[#38e8c6]/30 text-xs font-bold text-[#6ff5db]">
            <ShieldCheck className="h-4 w-4 text-[#38e8c6]" />
            <span>
              {primusStatus.configured
                ? "Primus zkTLS Live"
                : "Local Dev Preview"}
            </span>
          </div>
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-bold ${
                  active
                    ? "bg-gradient-to-r from-[#ff7849] to-[#f6c465] text-[#1a1210]"
                    : "text-[#dfd5c9] hover:bg-white/[0.06]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
