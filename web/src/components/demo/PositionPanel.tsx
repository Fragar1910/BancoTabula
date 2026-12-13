import { Card, CardTitle, Stat } from "@/components/ui/card";
import { eur, healthLabel, num } from "@/lib/utils";

export type PositionData = {
  nav: number;
  collateral: number;
  collateralValue: number;
  debt: number;
  feesOwed: number;
  creditLimit: number;
  maxBorrow: number;
  availableToBorrow: number;
  healthFactor: number;
  walletShares: number;
  walletEur: number;
  oracleSuspended?: boolean;
};

export function PositionPanel({ p }: { p: PositionData }) {
  const hf = p.healthFactor;
  const tone = hf < 1 ? "bad" : hf < 1.1 ? "warn" : "ok";
  const ltvUsed = p.collateralValue > 0 ? ((p.debt + p.feesOwed) / p.collateralValue) * 100 : 0;
  const obligations = p.debt + p.feesOwed;
  // Caída de NAV que lleva el factor de salud a 1: 1 − deuda / (valor × 85 %)
  const cushion = obligations > 0 && p.collateralValue > 0 ? Math.max(0, (1 - obligations / (p.collateralValue * 0.85)) * 100) : null;
  return (
    <Card className="space-y-5">
      <div className="flex items-center justify-between">
        <CardTitle>Posición de la tesorería</CardTitle>
        {p.oracleSuspended && (
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-600">Oráculo suspendido</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Stat label="Colateral (BTMF)" value={num(p.collateral)} hint={`Valor ${eur(p.collateralValue)} · NAV ${p.nav.toFixed(4)} €`} />
        <Stat label="Deuda (principal + interés)" value={eur(p.debt)} />
        <Stat label="Comisiones pendientes" value={eur(p.feesOwed)} hint="apertura + custodia" />
        <Stat label="Disponible" value={eur(p.availableToBorrow)} hint={`Línea ${eur(p.creditLimit)} · LTV máx ${eur(p.maxBorrow)}`} />
        <Stat label="Factor de salud" value={healthLabel(hf)} tone={tone} hint="< 1 → liquidable (umbral 85 %)" />
        <Stat label="LTV usado" value={`${ltvUsed.toFixed(1)} %`} tone={ltvUsed > 85 ? "bad" : ltvUsed > 80 ? "warn" : "ok"} hint="máx. 80 % para disponer" />
      </div>
      <LtvBar used={ltvUsed} />
      <p className="text-xs text-[var(--muted)]">
        Colchón: el NAV tendría que caer{" "}
        <span className="font-mono text-[var(--ink)]">{cushion === null ? "—" : `${cushion.toFixed(1)} %`}</span> para que la
        posición fuera liquidable.
      </p>
      <div className="grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-4">
        <Stat label="Billetera · BTMF" value={num(p.walletShares)} />
        <Stat label="Billetera · EUR" value={eur(p.walletEur)} />
      </div>
    </Card>
  );
}

function LtvBar({ used }: { used: number }) {
  const w = Math.min(used, 100);
  return (
    <div>
      <div className="relative h-3 overflow-hidden rounded-full bg-[var(--soft)]">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${w}%`, background: used > 85 ? "#ef4444" : used > 80 ? "#f59e0b" : "var(--brand)" }}
        />
        <div className="absolute top-0 h-full w-px bg-amber-400" style={{ left: "80%" }} />
        <div className="absolute top-0 h-full w-px bg-red-400" style={{ left: "85%" }} />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-[var(--muted)]">
        <span>0 %</span>
        <span>LTV 80 % · umbral 85 %</span>
        <span>100 %</span>
      </div>
    </div>
  );
}
