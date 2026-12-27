import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  DM_Sans,
  IBM_Plex_Mono,
} from "next/font/google";
import "./globals.css";
import { MaritimeChartBackdrop } from "@/components/MaritimeChartBackdrop";
import { SessionProvider } from "@/components/SessionProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BerthClear | Programmable Freight & Customs Settlement",
  description:
    "Cross border Letter of Credit escrow and automated late demurrage settlement verified via Primus zkTLS carrier tracking proofs on Base.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#ff7849]/30 selection:text-[#fbf6ee]">
        <MaritimeChartBackdrop />
        <SessionProvider>
          <Navbar />
          <main className="relative z-10 flex-1 w-full">{children}</main>
          <Footer />
        </SessionProvider>
      </body>
    </html>
  );
}
