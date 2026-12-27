"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type WalletBrand = "metamask" | "rabby" | "okx" | "coinbase";

export interface TradeSession {
  walletAddress: string;
  walletBrand: WalletBrand;
  companyName: string;
  role: "exporter" | "importer";
  connectedAt: string;
}

export interface PrimusStatusState {
  configured: boolean;
  mode: "live" | "preview";
  appId: string;
  templateId: string;
  attestorAddress: string;
  loaded: boolean;
}

interface SessionContextValue {
  session: TradeSession | null;
  primusStatus: PrimusStatusState;
  connectDesk: (opts: {
    walletBrand: WalletBrand;
    companyName: string;
    role: "exporter" | "importer";
    customWallet?: string;
  }) => Promise<TradeSession>;
  disconnectDesk: () => void;
}

const STORAGE_KEY = "berthclear_trade_session_v1";

const DEFAULT_WALLETS: Record<WalletBrand, string> = {
  metamask: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  rabby: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
  okx: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
  coinbase: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<TradeSession | null>(null);
  const [primusStatus, setPrimusStatus] = useState<PrimusStatusState>({
    configured: false,
    mode: "preview",
    appId: "",
    templateId: "berthclear-waybill-v1",
    attestorAddress: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
    loaded: false,
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TradeSession;
        if (parsed?.walletAddress) setSession(parsed);
      }
    } catch {}

    fetch("/api/primus/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setPrimusStatus({
          configured: Boolean(data.configured),
          mode: data.configured ? "live" : "preview",
          appId: data.appId || "",
          templateId: data.templateId || "berthclear-waybill-v1",
          attestorAddress:
            data.attestorAddress ||
            "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
          loaded: true,
        });
      })
      .catch(() => setPrimusStatus((p) => ({ ...p, loaded: true })));
  }, []);

  const connectDesk = useCallback(
    async (opts: {
      walletBrand: WalletBrand;
      companyName: string;
      role: "exporter" | "importer";
      customWallet?: string;
    }) => {
      let resolved = opts.customWallet?.trim() || "";
      if (!resolved && typeof window !== "undefined" && "ethereum" in window) {
        try {
          const eth = (
            window as unknown as {
              ethereum?: {
                request: (a: { method: string }) => Promise<string[]>;
              };
            }
          ).ethereum;
          if (eth) {
            const accs = await eth.request({ method: "eth_requestAccounts" });
            if (Array.isArray(accs) && accs[0]) resolved = accs[0];
          }
        } catch {}
      }
      if (!resolved) resolved = DEFAULT_WALLETS[opts.walletBrand];

      const next: TradeSession = {
        walletAddress: resolved,
        walletBrand: opts.walletBrand,
        companyName: opts.companyName.trim() || "Maritime Export Desk",
        role: opts.role,
        connectedAt: new Date().toISOString(),
      };
      setSession(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    },
    []
  );

  const disconnectDesk = useCallback(() => {
    setSession(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  return (
    <SessionContext.Provider
      value={{ session, primusStatus, connectDesk, disconnectDesk }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useTradeSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useTradeSession must be inside SessionProvider");
  return ctx;
}
