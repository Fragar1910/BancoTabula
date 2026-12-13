// Direcciones de los contratos desplegados.
// Se actualizan con `cd ../web3 && ./update-abi.sh 80002` tras `forge script script/Deploy.s.sol`.
import { zeroAddress, type Address } from "viem";
import deployed from "./deployed-addresses.json";

export const CONTRACTS = {
  chainId: deployed.chainId,
  identityRegistry: deployed.identityRegistry as Address,
  fundToken: deployed.fundToken as Address,
  eurToken: deployed.eurToken as Address,
  navOracle: deployed.navOracle as Address,
  lendingPool: deployed.lendingPool as Address,
  demoOnboarding: deployed.demoOnboarding as Address,
} as const;

/** true cuando ya hay contratos desplegados: la demo on-chain se activa. */
export const IS_DEPLOYED = CONTRACTS.lendingPool !== zeroAddress;

/** Parámetros del piloto (mismos valores que el constructor del pool en Deploy.s.sol). */
export const PILOT = {
  ltvBps: 8000,
  liquidationThresholdBps: 8500,
  liquidationBonusBps: 200,
  closeFactorBps: 5000,
  referenceRateBps: 200,
  spreadBps: 150,
  originationFeeBps: 20,
  custodyFeeBps: 5,
  navHeartbeatHours: 24, // piloto (REQ-ORACLE-006)
  navHeartbeatDaysDemo: 7, // demo en Amoy: Deploy.s.sol NAV_HEARTBEAT por defecto
  navMaxDeviationBps: 50,
} as const;

/** Exploradores de bloques por red. Anvil (31337) no tiene: se muestra el hash para copiarlo. */
export const EXPLORERS: Record<number, string> = {
  80002: "https://amoy.polygonscan.com",
  137: "https://polygonscan.com",
};

export const txUrl = (chainId: number, hash: string) =>
  EXPLORERS[chainId] ? `${EXPLORERS[chainId]}/tx/${hash}` : undefined;

export const addressUrl = (chainId: number, address: string) =>
  EXPLORERS[chainId] ? `${EXPLORERS[chainId]}/address/${address}` : undefined;
