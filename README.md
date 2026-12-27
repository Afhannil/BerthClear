# BerthClear

Programmable Cross Border Freight and Customs Settlement Protocol built on Primus zkTLS and Base ERC20 Escrow Contracts.

## Overview

BerthClear lets global importers and exporters replace slow bank Letters of Credit with programmable three stage Base ERC20 escrows across Maersk, DHL, FedEx, UPS, DPD, and TNT tracking feeds. Funds release sequentially across Origin Pickup, Customs Clearance, and Final Delivery once Primus zkTLS verifies official carrier status telemetry over HTTPS without revealing commercial invoice pricing or private API credentials.

## Core Capabilities

1. Sequential three checkpoint Letter of Credit escrows enforcing strict S1 to S2 to S3 progression.
2. Atomic Stage 3 late demurrage split formula automatically calculating capped hourly delay rebates to importers while releasing net settlement to exporters in one transaction.
3. Cryptographic Primus zkTLS verification pinning the official Primus attestor key, 15 minute freshness window, importer self settlement prevention, and dual waybill nullifier replay protection.
4. Public Customs Audit Ledger with HMAC signed Bill of Lading receipts, modal inspection, and one click CSV and JSON exports.
5. Smart Contract and Base Calldata Studio featuring `BerthClearEscrow.sol` with live ethers v6 encoding across Base Sepolia and Base Mainnet.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3006` in your browser.
