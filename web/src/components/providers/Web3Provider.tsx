"use client";

import { ReactNode, useState } from "react";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { polygonAmoy, foundry } from "wagmi/chains";
import { CONTRACTS } from "@/config/contracts";
import { Toaster } from "sonner";
import { wagmiConfig } from "@/lib/wagmi";
import "@rainbow-me/rainbowkit/styles.css";

export function Web3Provider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } })
  );
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          modalSize="compact"
          initialChain={CONTRACTS.chainId === foundry.id ? foundry : polygonAmoy}
          locale="es-419"
          theme={lightTheme({ accentColor: "#9252e8", accentColorForeground: "#ffffff", borderRadius: "medium" })}
        >
          {children}
          <Toaster theme="light" richColors position="bottom-right" />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
