"use client";

import {
  CARRIERS,
  TOKEN_LOGOS,
  isValidCarrier,
  type CarrierId,
  type SettlementToken,
} from "@/lib/types";
import type { WalletBrand } from "./SessionProvider";

export function BerthClearLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="bcGrad" x1="2" y1="2" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f6c465" />
          <stop offset="55%" stopColor="#ff7849" />
          <stop offset="100%" stopColor="#38e8c6" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="12"
        fill="#1e1514"
        stroke="url(#bcGrad)"
        strokeWidth="2.3"
      />
      <path
        d="M11 26L22 12L33 26"
        stroke="#fbf6ee"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 29.5H29"
        stroke="#ff7849"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="22" cy="21" r="3.2" fill="#38e8c6" />
    </svg>
  );
}

export function CarrierLogo({
  carrier,
  size = 24,
}: {
  carrier: CarrierId | string;
  size?: number;
  darkTile?: boolean;
}) {
  const safeId: CarrierId = isValidCarrier(carrier) ? carrier : "maersk";
  const meta = CARRIERS[safeId];
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl border border-[#f6c465]/30 bg-[#fbf6ee]/95 shadow-sm shrink-0"
      style={{ width: size + 14, height: size + 14 }}
    >
      <img
        src={meta.logo}
        alt={meta.shortName}
        width={size}
        height={size}
        className="object-contain"
        style={{ width: size, height: size }}
      />
    </span>
  );
}

export function TokenLogo({
  token,
  size = 18,
}: {
  token: SettlementToken;
  size?: number;
}) {
  return (
    <img
      src={TOKEN_LOGOS[token] || TOKEN_LOGOS.USDC}
      alt={token}
      width={size}
      height={size}
      className="object-contain shrink-0 rounded-full"
      style={{ width: size, height: size }}
    />
  );
}

const WALLET_META: Record<WalletBrand, { label: string; src: string }> = {
  metamask: { label: "MetaMask", src: "/images/wallets/metamask.svg" },
  rabby: { label: "Rabby Wallet", src: "/images/wallets/rabby.svg" },
  okx: { label: "OKX Wallet", src: "/images/wallets/okx.svg" },
  coinbase: { label: "Coinbase Wallet", src: "/images/wallets/coinbase.svg" },
};

export function WalletLogo({
  brand,
  size = 22,
}: {
  brand: WalletBrand;
  size?: number;
}) {
  const meta = WALLET_META[brand] || WALLET_META.metamask;
  return (
    <img
      src={meta.src}
      alt={meta.label}
      width={size}
      height={size}
      className="object-contain shrink-0"
      style={{ width: size, height: size }}
    />
  );
}
