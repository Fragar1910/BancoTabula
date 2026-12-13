"use client";

import { useState } from "react";
import { useAccount, useChainId, useReadContracts, useSwitchChain } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { maxUint256, parseEther } from "viem";
import { UserCheck, ArrowDownToLine, Banknote, Undo2, ArrowUpFromLine, Droplets, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PositionPanel } from "./PositionPanel";
import { CONTRACTS, IS_DEPLOYED, addressUrl } from "@/config/contracts";
import { TxHistory } from "./TxHistory";
import {
  CollateralLendingPoolABI, MMFShareTokenABI, EuroStablecoinMockABI, NAVOracleABI, DemoOnboardingABI, IdentityRegistryABI,
} from "@/lib/contracts";
import { useTx } from "@/hooks/useTx";
import { fromWad, shortAddr } from "@/lib/utils";

const MAX = 2n ** 256n - 1n;

export function OnchainDemo() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [depositAmt, setDepositAmt] = useState("10000");
  const [borrowAmt, setBorrowAmt] = useState("4000");

  const user = address ?? "0x0000000000000000000000000000000000000000";
  const reads = useReadContracts({
    allowFailure: true,
    query: { enabled: IS_DEPLOYED && isConnected, refetchInterval: 8000 },
    contracts: [
      { address: CONTRACTS.lendingPool, abi: CollateralLendingPoolABI, functionName: "positionOf", args: [user] },
      { address: CONTRACTS.fundToken, abi: MMFShareTokenABI, functionName: "balanceOf", args: [user] },
      { address: CONTRACTS.eurToken, abi: EuroStablecoinMockABI, functionName: "balanceOf", args: [user] },
      { address: CONTRACTS.navOracle, abi: NAVOracleABI, functionName: "latestNAV" },
      { address: CONTRACTS.identityRegistry, abi: IdentityRegistryABI, functionName: "isVerified", args: [user] },
      { address: CONTRACTS.fundToken, abi: MMFShareTokenABI, functionName: "allowance", args: [user, CONTRACTS.lendingPool] },
      { address: CONTRACTS.eurToken, abi: EuroStablecoinMockABI, functionName: "allowance", args: [user, CONTRACTS.lendingPool] },
      { address: CONTRACTS.lendingPool, abi: CollateralLendingPoolABI, functionName: "availableLiquidity" },
    ],
  });
  const { send, pending } = useTx(() => reads.refetch());

  if (!IS_DEPLOYED) {
    return (
      <Card className="space-y-3">
        <CardTitle>Contratos aún no desplegados</CardTitle>
        <p className="text-sm text-[var(--ink-soft)]">
          Despliega con <code className="text-[var(--brand)]">forge script script/Deploy.s.sol --rpc-url amoy --broadcast</code> y
          ejecuta <code className="text-[var(--brand)]">./update-abi.sh 80002</code> en <code>web3/</code>. Se rellenará{" "}
          <code>src/config/deployed-addresses.json</code> y esta pestaña se activará. Mientras tanto, usa la simulación.
        </p>
      </Card>
    );
  }

  if (!isConnected) {
    return (
      <Card className="flex flex-col items-center gap-4 py-10 text-center">
        <p className="text-[var(--ink-soft)]">Conecta una billetera (MetaMask, Rabby, Coinbase o WalletConnect) en {CONTRACTS.chainId === 31337 ? "Anvil (red local 31337)" : "Polygon Amoy"}.</p>
        <ConnectButton />
        <a className="text-xs text-[var(--brand)] underline" href="https://faucet.polygon.technology" target="_blank" rel="noreferrer">
          ¿Sin POL de prueba? Faucet de Polygon
        </a>
      </Card>
    );
  }

  if (chainId !== CONTRACTS.chainId) {
    const target = CONTRACTS.chainId === 31337 ? "Anvil (local)" : "Polygon Amoy";
    return (
      <Card className="flex items-center justify-between">
        <span>Estás en otra red. Los contratos están desplegados en {target}.</span>
        <Button onClick={() => switchChain({ chainId: CONTRACTS.chainId as 80002 | 31337 })}>Cambiar a {target}</Button>
      </Card>
    );
  }

  const [pos, shares, eurBal, nav, verified, fundAllow, eurAllow, liquidity] = reads.data ?? [];
  const p = pos?.result;
  const navTuple = nav?.result as readonly [bigint, bigint, boolean] | undefined;
  const isVerified = Boolean(verified?.result);
  const hfRaw = p?.healthFactor ?? MAX;

  const deposit = async () => {
    const amount = parseEther(depositAmt || "0");
    if ((fundAllow?.result ?? 0n) < amount) {
      const ok = await send("Autorizar BTMF", { address: CONTRACTS.fundToken, abi: MMFShareTokenABI, functionName: "approve", args: [CONTRACTS.lendingPool, maxUint256] });
      if (!ok) return;
    }
    await send("Aportar colateral", { address: CONTRACTS.lendingPool, abi: CollateralLendingPoolABI, functionName: "depositCollateral", args: [amount] });
  };

  const repay = async () => {
    if ((eurAllow?.result ?? 0n) < MAX / 2n) {
      const ok = await send("Autorizar EURd", { address: CONTRACTS.eurToken, abi: EuroStablecoinMockABI, functionName: "approve", args: [CONTRACTS.lendingPool, maxUint256] });
      if (!ok) return;
    }
    await send("Devolver todo", { address: CONTRACTS.lendingPool, abi: CollateralLendingPoolABI, functionName: "repay", args: [user, maxUint256] });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-4">
        <Card className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-[var(--muted)]">Cuenta</span><span className="font-mono">{shortAddr(address)}</span></div>
          <div className="flex justify-between"><span className="text-[var(--muted)]">KYC (IdentityRegistry)</span><span className={isVerified ? "text-emerald-600" : "text-amber-600"}>{isVerified ? "Verificada" : "Pendiente"}</span></div>
          <div className="flex justify-between"><span className="text-[var(--muted)]">Liquidez del pool</span><span className="font-mono">{fromWad(liquidity?.result as bigint | undefined).toLocaleString("es-ES")} EURd</span></div>
          {addressUrl(chainId, CONTRACTS.lendingPool) && (
            <a className="flex items-center gap-1 pt-1 text-xs text-[var(--brand)]" href={addressUrl(chainId, CONTRACTS.lendingPool)} target="_blank" rel="noreferrer">
              Pool en Polygonscan <ExternalLink size={12} />
            </a>
          )}
        </Card>

        <Card className="space-y-3">
          <CardTitle>Operativa</CardTitle>
          <Action n="1" title="Alta exprés (KYC + 10.000 BTMF + línea de 5.000 €)">
            <Button disabled={isVerified || !!pending} onClick={() => send("Alta KYC demo", { address: CONTRACTS.demoOnboarding, abi: DemoOnboardingABI, functionName: "onboard" })}>
              <UserCheck size={16} /> Darme de alta
            </Button>
          </Action>
          <Action n="2" title="Aportar participaciones como colateral">
            <input className="w-28 rounded-md border border-[var(--line)] bg-transparent px-2 py-1.5 font-mono text-sm" value={depositAmt} onChange={(e) => setDepositAmt(e.target.value)} />
            <Button disabled={!isVerified || !!pending} onClick={deposit}><ArrowDownToLine size={16} /> Aportar</Button>
          </Action>
          <Action n="3" title="Disponer EURd (máx. 80 % del valor y la línea)">
            <input className="w-28 rounded-md border border-[var(--line)] bg-transparent px-2 py-1.5 font-mono text-sm" value={borrowAmt} onChange={(e) => setBorrowAmt(e.target.value)} />
            <Button disabled={!isVerified || !!pending} onClick={() => send("Disponer préstamo", { address: CONTRACTS.lendingPool, abi: CollateralLendingPoolABI, functionName: "borrow", args: [parseEther(borrowAmt || "0")] })}>
              <Banknote size={16} /> Disponer
            </Button>
          </Action>
          <Action n="4" title="Devolver deuda y comisiones">
            <Button variant="outline" disabled={!!pending} onClick={() => send("Grifo EURd", { address: CONTRACTS.eurToken, abi: EuroStablecoinMockABI, functionName: "faucet" })}>
              <Droplets size={16} /> 1.000 EURd
            </Button>
            <Button disabled={!!pending} onClick={repay}><Undo2 size={16} /> Devolver todo</Button>
          </Action>
          <Action n="5" title="Retirar todo el colateral">
            <Button disabled={!p || p.collateral === 0n || !!pending} onClick={() => send("Retirar colateral", { address: CONTRACTS.lendingPool, abi: CollateralLendingPoolABI, functionName: "withdrawCollateral", args: [p!.collateral] })}>
              <ArrowUpFromLine size={16} /> Retirar
            </Button>
          </Action>
          {pending && <p className="text-xs text-[var(--muted)]">En curso: {pending}…</p>}
        </Card>
      </div>
      <div className="space-y-4">
      <PositionPanel
        p={{
          nav: fromWad(navTuple?.[0] ?? p?.nav),
          collateral: fromWad(p?.collateral),
          collateralValue: fromWad(p?.collateralValue),
          debt: fromWad(p?.debt),
          feesOwed: fromWad(p?.feesOwed),
          creditLimit: fromWad(p?.creditLimit),
          maxBorrow: fromWad(p?.maxBorrow),
          availableToBorrow: fromWad(p?.availableToBorrow),
          healthFactor: hfRaw === MAX ? Infinity : fromWad(hfRaw),
          walletShares: fromWad(shares?.result as bigint | undefined),
          walletEur: fromWad(eurBal?.result as bigint | undefined),
          oracleSuspended: navTuple?.[2],
        }}
      />
      <TxHistory chainId={chainId} account={address} />
      </div>
    </div>
  );
}

function Action({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--line)] p-3">
      <div className="mb-2 text-xs text-[var(--muted)]">
        <span className="mr-2 rounded bg-[var(--soft-2)] px-1.5 py-0.5 font-mono text-[var(--ink)]">{n}</span>
        {title}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
