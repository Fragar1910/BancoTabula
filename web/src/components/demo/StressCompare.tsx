"use client";

import { useState } from "react";
import { Bitcoin, Landmark, Zap, AlertTriangle, CheckCircle2, Gavel } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PILOT } from "@/config/contracts";
import { cn, eur } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Mismo cliente, mismo préstamo, dos colaterales:
//  - Bitcoin en un protocolo DeFi abierto (parámetros orientativos tipo Aave v3 WBTC)
//  - Participaciones del fondo monetario tokenizado de Banco Tabula (parámetros del piloto)
// ─────────────────────────────────────────────────────────────────────────────
const COLLATERAL = 10_000_000;

const BTC = { ltv: 0.73, threshold: 0.78, bonus: 0.05 }; // orientativos
const MMF = {
  ltv: PILOT.ltvBps / 10_000,
  threshold: PILOT.liquidationThresholdBps / 10_000,
  bonus: PILOT.liquidationBonusBps / 10_000,
};
const CLOSE_FACTOR = 0.5;

/** Supuesto: en el mismo episodio un monetario en euros se mueve ~1/50 de lo que se mueve bitcoin. */
const MMF_SENSITIVITY = 0.02;

const PRESETS = [
  { label: "Normal", drop: 0 },
  { label: "Corrección −10 %", drop: 10 },
  { label: "Dic. 2026: −28 % en 7 días", drop: 28 },
  { label: "Agresivo −40 %", drop: 40 },
  { label: "Crash −50 %", drop: 50 },
];

type Params = typeof BTC;

function evaluate(dropPct: number, p: Params, LOAN: number) {
  const value = COLLATERAL * (1 - dropPct / 100);
  const ltv = LOAN / value;
  const hf = (value * p.threshold) / LOAN;
  const liquidable = hf < 1;
  const repay = liquidable ? LOAN * CLOSE_FACTOR : 0;
  const seized = Math.min(repay * (1 + p.bonus), value);
  const penalty = repay * p.bonus; // lo que pierde el cliente por el bonus del liquidador
  const triggerDrop = (1 - LOAN / (COLLATERAL * p.threshold)) * 100; // caída que lleva HF a 1
  const status: "ok" | "warn" | "bad" = liquidable ? "bad" : ltv > p.ltv ? "warn" : "ok";
  return { value, ltv, hf, liquidable, repay, seized, penalty, triggerDrop, status };
}

export function StressCompare() {
  // Por defecto, escenario agresivo: con el préstamo de la presentación (LTV 50 %) bitcoin se liquida a partir de −36 %
  const [drop, setDrop] = useState(40);
  // Ejemplo de la presentación: 5 M€ contra 10 M€ de participaciones (LTV inicial 50 %)
  const [ltv0, setLtv0] = useState(50);
  const [sameDrop, setSameDrop] = useState(false);
  const LOAN = (COLLATERAL * ltv0) / 100;
  const mmfDrop = sameDrop ? drop : drop * MMF_SENSITIVITY;
  const btc = evaluate(drop, BTC, LOAN);
  const mmf = evaluate(mmfDrop, MMF, LOAN);

  return (
    <div className="space-y-6">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Zap size={16} className="text-[var(--gold)]" /> Mismo cliente, mismo préstamo, distinto colateral
            </CardTitle>
            <p className="mt-2 max-w-2xl text-sm text-[var(--ink-soft)]">
              El ejemplo de la presentación: una tesorería necesita <b>{eur(LOAN)}</b> un viernes a las 19:00 y aporta{" "}
              <b>{eur(COLLATERAL)}</b> de colateral (LTV inicial {ltv0} %). Mueve la caída del mercado y compara qué pasa si
              ese colateral es bitcoin o el fondo monetario tokenizado.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button key={p.label} size="sm" variant={drop === p.drop ? "gold" : "outline"} onClick={() => setDrop(p.drop)}>
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="drop" className="text-sm text-[var(--muted)]">Caída de bitcoin</label>
            <span className="font-mono text-3xl font-bold text-red-600">−{drop} %</span>
          </div>
          <input
            id="drop"
            type="range"
            min={0}
            max={60}
            step={1}
            value={drop}
            onChange={(e) => setDrop(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--gold)]"
          />
          <div className="flex justify-between text-[10px] text-[var(--muted)]">
            <span>0 %</span><span>−20 %</span><span>−40 %</span><span>−60 %</span>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="ltv0" className="text-sm text-[var(--muted)]">Préstamo sobre el colateral (LTV inicial)</label>
            <span className="font-mono text-lg font-semibold">{ltv0} % · {eur(LOAN)}</span>
          </div>
          <input id="ltv0" type="range" min={30} max={73} step={1} value={ltv0}
            onChange={(e) => setLtv0(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" />
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <input type="checkbox" checked={sameDrop} onChange={(e) => setSameDrop(e.target.checked)} />
          Aplicar la misma caída a los dos (para ver que no es solo cuestión de parámetros: es la volatilidad del activo)
        </label>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Side
          icon={<Bitcoin />}
          title="Colateral en bitcoin"
          subtitle="Protocolo DeFi abierto · LTV 73 % · umbral 78 % · bonus 5 % (orientativo)"
          drop={drop}
          r={btc}
          p={BTC}
        />
        <Side
          icon={<Landmark />}
          title="Fondo monetario tokenizado (EUTBL · BTMF en demo)"
          subtitle="Pool permisionado de Banco Tabula · LTV 80 % · umbral 85 % · bonus 2 %"
          drop={mmfDrop}
          r={mmf}
          p={MMF}
          highlight
        />
      </div>

      <Card className="text-xs text-[var(--muted)]">
        <p>
          Supuestos: el monetario se mueve un {MMF_SENSITIVITY * 100} % de lo que cae bitcoin en el mismo episodio (un fondo
          monetario invierte en depósitos y deuda a muy corto plazo); los parámetros de bitcoin son orientativos de
          protocolos tipo Aave. Liquidación del 50 % de la deuda por llamada. En la primera semana de diciembre de 2026
          bitcoin cayó un 27,9 % en siete días y se liquidaron más de 7.000 M$ en posiciones en dos días (3 y 4 de
          diciembre, Alphractal vía CryptoSlate).
        </p>
      </Card>
    </div>
  );
}

function Side({
  icon, title, subtitle, drop, r, p, highlight,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  drop: number;
  r: ReturnType<typeof evaluate>;
  p: Params;
  highlight?: boolean;
}) {
  const badge =
    r.status === "bad"
      ? { text: "LIQUIDADA", cls: "bg-red-500/20 text-red-600 border-red-500/40", icon: <Gavel size={18} /> }
      : r.status === "warn"
        ? { text: "SIN MARGEN PARA DISPONER", cls: "bg-amber-500/15 text-amber-600 border-amber-500/40", icon: <AlertTriangle size={18} /> }
        : { text: "SANA", cls: "bg-emerald-500/15 text-emerald-600 border-emerald-500/40", icon: <CheckCircle2 size={18} /> };
  const ltvPct = Math.min(r.ltv * 100, 100);

  return (
    <Card className={cn("space-y-5 transition-colors", r.status === "bad" && "border-red-500/50", highlight && r.status === "ok" && "border-[var(--brand)]/50")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-semibold">
            <span className={highlight ? "text-[var(--brand)]" : "text-orange-500"}>{icon}</span> {title}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">{subtitle}</div>
        </div>
        <span className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold", badge.cls)}>
          {badge.icon} {badge.text}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <Metric label="Caída del colateral" value={`−${drop.toFixed(drop < 1 ? 2 : 1)} %`} />
        <Metric label="Valor del colateral" value={eur(r.value)} />
        <Metric label="Factor de salud" value={r.hf.toFixed(2)} tone={r.status} />
      </div>

      <div>
        <div className="relative h-4 overflow-hidden rounded-full bg-[var(--soft)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${ltvPct}%`, background: r.status === "bad" ? "#ef4444" : r.status === "warn" ? "#f59e0b" : "var(--brand)" }}
          />
          <div className="absolute top-0 h-full w-0.5 bg-amber-400" style={{ left: `${p.ltv * 100}%` }} />
          <div className="absolute top-0 h-full w-0.5 bg-red-400" style={{ left: `${p.threshold * 100}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-[var(--muted)]">
          <span>LTV actual <b className="font-mono text-[var(--ink)]">{(r.ltv * 100).toFixed(1)} %</b></span>
          <span>máx. {p.ltv * 100} % · liquidación {p.threshold * 100} %</span>
        </div>
      </div>

      {r.liquidable ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm">
          <div className="font-semibold text-red-600">Se ejecuta el colateral</div>
          <p className="mt-1 text-[var(--ink-soft)]">
            El liquidador paga {eur(r.repay)} de deuda y se lleva {eur(r.seized)} en colateral. La tesorería pierde{" "}
            <b className="text-red-600">{eur(r.penalty)}</b> de bonus y vende en el peor momento.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4 text-sm text-[var(--ink-soft)]">
          Colchón: el colateral tendría que caer{" "}
          <b className="font-mono text-[var(--ink)]">{r.triggerDrop.toFixed(1)} %</b> para liquidar.
          {highlight && " El fondo sigue rindiendo y la empresa conserva su liquidez 24/7."}
        </div>
      )}
    </Card>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "ok" | "warn" | "bad" }) {
  const color = tone === "bad" ? "text-red-600" : tone === "warn" ? "text-amber-600" : "text-[var(--ink)]";
  return (
    <div className="rounded-lg bg-[var(--soft)] px-2 py-3">
      <div className="text-[11px] text-[var(--muted)]">{label}</div>
      <div className={cn("mt-1 font-mono text-base font-semibold", color)}>{value}</div>
    </div>
  );
}
