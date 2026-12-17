import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import {
  injectedWallet,
  metaMaskWallet,
  rabbyWallet,
  coinbaseWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { fallback, http } from "wagmi";
import { polygonAmoy, foundry } from "wagmi/chains";

// RainbowKit + wagmi + viem, como en el proyecto de trazabilidad de baterías.
//
// Sin un projectId real de WalletConnect (gratis en cloud.reown.com) NO se cargan los conectores que dependen
// del relay de WalletConnect ni el SDK de MetaMask: con un id falso fallan en silencio y la segunda conexión
// suele quedarse colgada. En ese caso MetaMask se conecta por la extensión (EIP-6963), que es lo más estable.
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
const hasWalletConnect = Boolean(projectId && projectId.length > 10);

export const wagmiConfig = getDefaultConfig({
  appName: "Banco Tabula · Crédito 24/7 con colateral tokenizado",
  projectId: projectId || "banco-tabula-demo",
  chains: [polygonAmoy, foundry],
  transports: {
    // El RPC oficial rpc-amoy.polygon.technology dejó de resolver (dic. 2026): se usan RPC públicos con respaldo.
    [polygonAmoy.id]: fallback([
      ...(process.env.NEXT_PUBLIC_AMOY_RPC_URL ? [http(process.env.NEXT_PUBLIC_AMOY_RPC_URL)] : []),
      http("https://polygon-amoy-bor-rpc.publicnode.com"),
      http("https://polygon-amoy.drpc.org"),
    ]),
    [foundry.id]: http("http://127.0.0.1:8545"),
  },
  wallets: hasWalletConnect
    ? [
        { groupName: "Recomendadas", wallets: [metaMaskWallet, rabbyWallet, coinbaseWallet] },
        { groupName: "Otras", wallets: [walletConnectWallet, injectedWallet] },
      ]
    : [{ groupName: "Billeteras del navegador", wallets: [injectedWallet, rabbyWallet, coinbaseWallet] }],
  ssr: true,
});
