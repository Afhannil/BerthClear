import { ethers } from "ethers";
import type { TradeEscrow } from "./types";

export interface BaseNetworkSpec {
  id: "baseSepolia" | "baseMainnet";
  label: string;
  chainId: number;
  rpcUrl: string;
  explorerBase: string;
  primusVerifier: string;
  usdcAddress: string;
  usdtAddress: string;
  wethAddress: string;
}

export const BASE_NETWORKS: Record<
  "baseSepolia" | "baseMainnet",
  BaseNetworkSpec
> = {
  baseSepolia: {
    id: "baseSepolia",
    label: "Base Sepolia Testnet",
    chainId: 84532,
    rpcUrl: "https://sepolia.base.org",
    explorerBase: "https://sepolia.basescan.org",
    primusVerifier: "0x1Ad7fD53206fDc3979C672C0466A1c48AF47B431",
    usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    usdtAddress: "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06",
    wethAddress: "0x4200000000000000000000000000000000000006",
  },
  baseMainnet: {
    id: "baseMainnet",
    label: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    explorerBase: "https://basescan.org",
    primusVerifier: "0xCE7cefB3B5A7eB44B59F60327A53c9Ce53B0afdE",
    usdcAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    usdtAddress: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2",
    wethAddress: "0x4200000000000000000000000000000000000006",
  },
};

export const ESCROW_ABI = [
  "function openTradeEscrow(bytes32 escrowId, address exporter, address settlementToken, bytes32 carrierHash, bytes32 routeHash, uint256[3] stageAmounts, uint256 graceDelayHours, uint256 hourlyDemurrageRate, uint256 maxDemurrageCap, uint256 expiresAt)",
  "function settleCheckpoint(bytes32 escrowId, uint8 stageIndex, bytes32 waybillRefHash, uint256 delayHours, tuple(address recipient, tuple(string url, string header, string method, string body) request, tuple(string keyName, string parseType, string parsePath)[] reponseResolve, string data, string attConditions, uint64 timestamp, string additionParams, tuple(address attestorAddr, string url)[] attestors, bytes[] signatures) attestation)",
  "function extendDeliveryGrace(bytes32 escrowId, uint256 extraHours)",
  "function reclaimExpiredEscrow(bytes32 escrowId)",
];

const iface = new ethers.Interface(ESCROW_ABI);

export function resolveTokenAddress(
  token: "USDC" | "USDT" | "ETH",
  networkKey: "baseSepolia" | "baseMainnet"
): string {
  const net = BASE_NETWORKS[networkKey];
  if (token === "USDC") return net.usdcAddress;
  if (token === "USDT") return net.usdtAddress;
  return net.wethAddress;
}

export function scaleTokenUnits(
  amount: number,
  token: "USDC" | "USDT" | "ETH"
): bigint {
  const decimals = token === "ETH" ? 18 : 6;
  return ethers.parseUnits(String(amount), decimals);
}

export function encodeOpenTradeEscrowCalldata(
  escrow: TradeEscrow,
  networkKey: "baseSepolia" | "baseMainnet"
): string {
  const escrowIdBytes = ethers.keccak256(ethers.toUtf8Bytes(escrow.id));
  const tokenAddr = resolveTokenAddress(escrow.settlementToken, networkKey);
  const carrierHash = ethers.keccak256(ethers.toUtf8Bytes(escrow.carrier));
  const routeHash = ethers.keccak256(
    ethers.toUtf8Bytes(`${escrow.originPort}:${escrow.destinationPort}`)
  );
  const amounts: [bigint, bigint, bigint] = [
    scaleTokenUnits(escrow.checkpoints[0].payoutAmount, escrow.settlementToken),
    scaleTokenUnits(escrow.checkpoints[1].payoutAmount, escrow.settlementToken),
    scaleTokenUnits(escrow.checkpoints[2].payoutAmount, escrow.settlementToken),
  ];
  const expiresSec = BigInt(
    Math.floor(new Date(escrow.expiresAt).getTime() / 1000)
  );
  return iface.encodeFunctionData("openTradeEscrow", [
    escrowIdBytes,
    ethers.getAddress(escrow.exporterWallet.toLowerCase()),
    tokenAddr,
    carrierHash,
    routeHash,
    amounts,
    BigInt(escrow.graceDelayHours),
    scaleTokenUnits(escrow.hourlyDemurrageRate, escrow.settlementToken),
    scaleTokenUnits(escrow.maxDemurrageCap, escrow.settlementToken),
    expiresSec,
  ]);
}

export function encodeSettleCheckpointCalldata(
  escrow: TradeEscrow,
  stageIndex: 0 | 1 | 2,
  waybillRef: string,
  delayHours: number
): string {
  const escrowIdBytes = ethers.keccak256(ethers.toUtf8Bytes(escrow.id));
  const wbHash = ethers.keccak256(ethers.toUtf8Bytes(waybillRef));
  const recipient = ethers.getAddress(escrow.exporterWallet.toLowerCase());
  const att = {
    recipient,
    request: {
      url: escrow.trackingEndpoint,
      header: "",
      method: "GET",
      body: "",
    },
    reponseResolve: [
      {
        keyName: "clearanceStatus",
        parseType: "json",
        parsePath: escrow.jsonPath,
      },
    ],
    data: JSON.stringify({
      waybillRef,
      stageCode: escrow.checkpoints[stageIndex].code,
      delayHours,
    }),
    attConditions: JSON.stringify([
      {
        field: escrow.jsonPath,
        op: "=",
        value: escrow.checkpoints[stageIndex].requiredEvent,
      },
    ]),
    timestamp: BigInt(Math.floor(Date.now() / 1000)),
    additionParams: JSON.stringify({ escrowId: escrow.id, stageIndex }),
    attestors: [
      {
        attestorAddr: "0x5Ed3176045F68617B0958a61ac1868875C98C14d",
        url: "https://attestor.primuslabs.xyz",
      },
    ],
    signatures: ["0x" + "1b".repeat(65)],
  };

  return iface.encodeFunctionData("settleCheckpoint", [
    escrowIdBytes,
    stageIndex,
    wbHash,
    BigInt(delayHours),
    att,
  ]);
}

export function encodeExtendGraceCalldata(
  escrow: TradeEscrow,
  extraHours: number
): string {
  const escrowIdBytes = ethers.keccak256(ethers.toUtf8Bytes(escrow.id));
  return iface.encodeFunctionData("extendDeliveryGrace", [
    escrowIdBytes,
    BigInt(extraHours),
  ]);
}

export function encodeReclaimEscrowCalldata(escrow: TradeEscrow): string {
  const escrowIdBytes = ethers.keccak256(ethers.toUtf8Bytes(escrow.id));
  return iface.encodeFunctionData("reclaimExpiredEscrow", [escrowIdBytes]);
}

export const BERTHCLEAR_ESCROW_SOLIDITY = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { IPrimusZKTLS, Attestation } from "@primuslabs/zktls-contracts/src/IPrimusZKTLS.sol";

interface IERC20Minimal {
    function transfer(address to, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}

/**
 * @title BerthClearEscrow
 * @notice Programmable 3-stage cross-border Letter of Credit and Customs Settlement Escrow
 *         verified by Primus zkTLS carrier tracking attestations with atomic late demurrage splits.
 */
contract BerthClearEscrow {
    uint256 public constant MAX_PROOF_AGE_SECONDS = 15 minutes;
    uint256 public constant MAX_FUTURE_SKEW_SECONDS = 2 minutes;

    IPrimusZKTLS public immutable primusVerifier;
    address public immutable officialAttestor;

    enum EscrowStatus {
        OPEN,
        IN_TRANSIT,
        SETTLED,
        RECLAIMED
    }

    struct Checkpoint {
        uint256 payoutAmount;
        bool settled;
        bytes32 receiptNullifier;
    }

    struct TradeEscrow {
        bytes32 escrowId;
        address importer;
        address exporter;
        address settlementToken;
        bytes32 carrierHash;
        bytes32 routeHash;
        uint256 totalValue;
        uint256 settledValue;
        uint256 graceDelayHours;
        uint256 hourlyDemurrageRate;
        uint256 maxDemurrageCap;
        uint256 expiresAt;
        EscrowStatus status;
    }

    mapping(bytes32 => TradeEscrow) public escrows;
    mapping(bytes32 => Checkpoint[3]) public checkpoints;
    mapping(bytes32 => bool) public usedAttestations;
    mapping(bytes32 => bool) public usedStageNullifiers;

    event TradeEscrowOpened(
        bytes32 indexed escrowId,
        address indexed importer,
        address indexed exporter,
        address settlementToken,
        uint256 totalValue,
        uint256 expiresAt
    );

    event CheckpointSettled(
        bytes32 indexed escrowId,
        uint8 indexed stageIndex,
        bytes32 waybillRefHash,
        uint256 delayHours,
        uint256 exporterPayout,
        uint256 importerDemurrageRebate,
        bytes32 nullifierHash
    );

    event DeliveryGraceExtended(
        bytes32 indexed escrowId,
        uint256 extraHours,
        uint256 newGraceDelayHours
    );

    event ExpiredEscrowReclaimed(
        bytes32 indexed escrowId,
        address indexed importer,
        uint256 reclaimedAmount
    );

    error InvalidParameters();
    error EscrowAlreadyExists();
    error EscrowNotFound();
    error EscrowClosed();
    error ImporterSelfSettlementBlocked();
    error InvalidStageIndex();
    error PreviousStageNotSettled();
    error StageAlreadySettled();
    error ProofTooStaleOrFuture();
    error UntrustedAttestor();
    error AttestationAlreadyUsed();
    error StageNullifierAlreadyUsed();
    error UnauthorizedImporter();
    error EscrowNotExpired();
    error TokenTransferFailed();

    constructor(address verifierAddress, address expectedAttestor) {
        if (verifierAddress == address(0) || expectedAttestor == address(0)) {
            revert InvalidParameters();
        }
        primusVerifier = IPrimusZKTLS(verifierAddress);
        officialAttestor = expectedAttestor;
    }

    /**
     * @notice Lock ERC20 Letter of Credit capital across 3 sequential freight checkpoints.
     */
    function openTradeEscrow(
        bytes32 escrowId,
        address exporter,
        address settlementToken,
        bytes32 carrierHash,
        bytes32 routeHash,
        uint256[3] calldata stageAmounts,
        uint256 graceDelayHours,
        uint256 hourlyDemurrageRate,
        uint256 maxDemurrageCap,
        uint256 expiresAt
    ) external {
        if (escrows[escrowId].importer != address(0)) revert EscrowAlreadyExists();
        if (
            exporter == address(0) ||
            exporter == msg.sender ||
            settlementToken == address(0) ||
            expiresAt <= block.timestamp
        ) {
            revert InvalidParameters();
        }
        if (stageAmounts[0] == 0 || stageAmounts[1] == 0 || stageAmounts[2] == 0) {
            revert InvalidParameters();
        }

        uint256 totalValue = stageAmounts[0] + stageAmounts[1] + stageAmounts[2];
        bool ok = IERC20Minimal(settlementToken).transferFrom(msg.sender, address(this), totalValue);
        if (!ok) revert TokenTransferFailed();

        escrows[escrowId] = TradeEscrow({
            escrowId: escrowId,
            importer: msg.sender,
            exporter: exporter,
            settlementToken: settlementToken,
            carrierHash: carrierHash,
            routeHash: routeHash,
            totalValue: totalValue,
            settledValue: 0,
            graceDelayHours: graceDelayHours,
            hourlyDemurrageRate: hourlyDemurrageRate,
            maxDemurrageCap: maxDemurrageCap,
            expiresAt: expiresAt,
            status: EscrowStatus.OPEN
        });

        for (uint8 i = 0; i < 3; i++) {
            checkpoints[escrowId][i] = Checkpoint({
                payoutAmount: stageAmounts[i],
                settled: false,
                receiptNullifier: bytes32(0)
            });
        }

        emit TradeEscrowOpened(
            escrowId,
            msg.sender,
            exporter,
            settlementToken,
            totalValue,
            expiresAt
        );
    }

    /**
     * @notice Verify a Primus zkTLS carrier tracking proof and settle the matching freight checkpoint.
     *         Stage 3 atomically splits late delivery demurrage back to the importer when delay exceeds grace.
     */
    function settleCheckpoint(
        bytes32 escrowId,
        uint8 stageIndex,
        bytes32 waybillRefHash,
        uint256 delayHours,
        Attestation calldata attestation
    ) external {
        TradeEscrow storage lc = escrows[escrowId];
        if (lc.importer == address(0)) revert EscrowNotFound();
        if (lc.status == EscrowStatus.SETTLED || lc.status == EscrowStatus.RECLAIMED) {
            revert EscrowClosed();
        }
        if (block.timestamp > lc.expiresAt) revert EscrowClosed();
        if (msg.sender == lc.importer) revert ImporterSelfSettlementBlocked();
        if (stageIndex > 2) revert InvalidStageIndex();
        if (waybillRefHash == bytes32(0)) revert InvalidParameters();

        if (stageIndex > 0 && !checkpoints[escrowId][stageIndex - 1].settled) {
            revert PreviousStageNotSettled();
        }

        Checkpoint storage cp = checkpoints[escrowId][stageIndex];
        if (cp.settled) revert StageAlreadySettled();

        uint256 proofSeconds = attestation.timestamp > 1e12
            ? attestation.timestamp / 1000
            : attestation.timestamp;
        if (
            proofSeconds == 0 ||
            proofSeconds + MAX_PROOF_AGE_SECONDS < block.timestamp ||
            proofSeconds > block.timestamp + MAX_FUTURE_SKEW_SECONDS
        ) {
            revert ProofTooStaleOrFuture();
        }

        if (
            attestation.attestors.length == 0 ||
            attestation.attestors[0].attestorAddr != officialAttestor
        ) {
            revert UntrustedAttestor();
        }

        bytes32 attHash = keccak256(abi.encode(attestation));
        if (usedAttestations[attHash]) revert AttestationAlreadyUsed();

        bytes32 stageNullifier = keccak256(
            abi.encodePacked(escrowId, stageIndex, waybillRefHash)
        );
        if (usedStageNullifiers[stageNullifier]) revert StageNullifierAlreadyUsed();

        // Canonical on-chain Primus zkTLS verification
        primusVerifier.verifyAttestation(attestation);

        usedAttestations[attHash] = true;
        usedStageNullifiers[stageNullifier] = true;
        cp.settled = true;
        cp.receiptNullifier = stageNullifier;

        uint256 demurrageRebate = 0;
        if (stageIndex == 2 && delayHours > lc.graceDelayHours && lc.hourlyDemurrageRate > 0) {
            uint256 billableHours = delayHours - lc.graceDelayHours;
            uint256 rawPenalty = billableHours * lc.hourlyDemurrageRate;
            uint256 capped = rawPenalty > lc.maxDemurrageCap ? lc.maxDemurrageCap : rawPenalty;
            demurrageRebate = capped > cp.payoutAmount ? cp.payoutAmount : capped;
        }

        uint256 exporterNet = cp.payoutAmount - demurrageRebate;
        lc.settledValue += cp.payoutAmount;
        lc.status = stageIndex == 2 ? EscrowStatus.SETTLED : EscrowStatus.IN_TRANSIT;

        if (exporterNet > 0) {
            bool okExp = IERC20Minimal(lc.settlementToken).transfer(lc.exporter, exporterNet);
            if (!okExp) revert TokenTransferFailed();
        }

        if (demurrageRebate > 0) {
            bool okImp = IERC20Minimal(lc.settlementToken).transfer(lc.importer, demurrageRebate);
            if (!okImp) revert TokenTransferFailed();
        }

        emit CheckpointSettled(
            escrowId,
            stageIndex,
            waybillRefHash,
            delayHours,
            exporterNet,
            demurrageRebate,
            stageNullifier
        );
    }

    /**
     * @notice Grant supplemental grace hours during force majeure port congestion.
     */
    function extendDeliveryGrace(bytes32 escrowId, uint256 extraHours) external {
        TradeEscrow storage lc = escrows[escrowId];
        if (lc.importer == address(0)) revert EscrowNotFound();
        if (msg.sender != lc.importer) revert UnauthorizedImporter();
        if (lc.status == EscrowStatus.SETTLED || lc.status == EscrowStatus.RECLAIMED) {
            revert EscrowClosed();
        }
        if (extraHours == 0) revert InvalidParameters();

        lc.graceDelayHours += extraHours;
        emit DeliveryGraceExtended(escrowId, extraHours, lc.graceDelayHours);
    }

    /**
     * @notice Reclaim remaining unsettled Letter of Credit funds after policy expiry.
     */
    function reclaimExpiredEscrow(bytes32 escrowId) external {
        TradeEscrow storage lc = escrows[escrowId];
        if (lc.importer == address(0)) revert EscrowNotFound();
        if (msg.sender != lc.importer) revert UnauthorizedImporter();
        if (block.timestamp <= lc.expiresAt) revert EscrowNotExpired();
        if (lc.status == EscrowStatus.RECLAIMED) revert EscrowClosed();

        uint256 remaining = lc.totalValue - lc.settledValue;
        lc.status = EscrowStatus.RECLAIMED;

        if (remaining > 0) {
            bool ok = IERC20Minimal(lc.settlementToken).transfer(lc.importer, remaining);
            if (!ok) revert TokenTransferFailed();
        }

        emit ExpiredEscrowReclaimed(escrowId, lc.importer, remaining);
    }
}`;
