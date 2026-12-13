"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, UserCheck, ArrowDownToLine, Banknote, CalendarClock, TrendingDown, ShieldAlert, Gavel, Undo2, ArrowUpFromLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PositionPanel } from "./PositionPanel";
import {
  initialState, sim, SimState, SimResult, collateralValue, maxBorrow, healthFactor, availableToBorrow, DEMO_CLIENT,
} from "@/lib/simulator";
import { eur } from "@/lib/utils";

type Step = { id: string; label: string; icon: React.ReactNode; run: (s: SimState) => SimResult; note: string };

// Recorrido principal: el ejemplo de la presentación (10 M€ de fondo, 5 M€ un viernes a las 19:00, devuelve el lunes)
const STEPS: Step[] = [
  { id: "kyc", label: "1 · Alta KYB", icon: <UserCheck size={16} />, run: sim.onboard, note: "Banco Tabula verifica a la empresa, la añade a la whitelist y le concede una línea de 5 M€ (comisión de apertura 0,20 %)." },
  { id: "dep", label: "2 · Aportar 10 M BTMF", icon: <ArrowDownToLine size={16} />, run: (s) => sim.deposit(s, DEMO_CLIENT.shares), note: "Las participaciones del monetario pasan al pool como prenda, sin venderse." },
  { id: "bor", label: "3 · Disponer 5 M€", icon: <Banknote size={16} />, run: (s) => sim.borrow(s, DEMO_CLIENT.firstDraw), note: "Viernes 19:00, con T2 cerrado: 5 M€ en EURe en minutos, sin vender el fondo. LTV usado ≈ 50 %, lejos del 80 %." },
  { id: "wk", label: "4 · Pasa el fin de semana", icon: <CalendarClock size={16} />, run: (s) => sim.advanceDays(s, 3, "Lunes 19:00"), note: "El fondo sigue rindiendo al 2,2 % mientras se devenga el 3,5 % del préstamo (tres días: unos 1.440 € de intereses)." },
  { id: "nav", label: "5 · Estrés: NAV −0,6 %", icon: <TrendingDown size={16} />, run: (s) => sim.publishNav(s, s.nav * 0.994), note: "Una caída moderada (como en tensiones de mercado reales) supera el 0,5 % y activa el cortacircuitos." },
  { id: "res", label: "6 · Guardián revisa y reanuda", icon: <ShieldAlert size={16} />, run: sim.resumeOracle, note: "Riesgos valida el dato. La posición sigue sana: el NAV tendría que caer más de un 40 % para liquidar." },
  { id: "rep", label: "7 · Devolver todo", icon: <Undo2 size={16} />, run: sim.repayAll, note: "Lunes: la empresa devuelve. Las comisiones van a tesorería y el principal + interés al pool." },
  { id: "wd", label: "8 · Retirar colateral", icon: <ArrowUpFromLine size={16} />, run: sim.withdrawAll, note: "Sin deuda, la prenda se libera al instante." },
];

// Escenario teórico, fuera del recorrido: enseña la mecánica de liquidación
const STRESS: Step[] = [
  { id: "max", label: "Disponer hasta el 80 %", icon: <Banknote size={16} />, run: (s) => sim.borrow(s, Math.floor(availableToBorrow(s))), note: "Requiere una línea mayor: la amplía a 8 M€." },
  { id: "drop", label: "NAV −8 % (teórico)", icon: <TrendingDown size={16} />, run: (s) => sim.publishNav(s, s.nav * 0.92), note: "Improbable en un monetario; sirve para ver el mecanismo." },
  { id: "res2", label: "Reanudar oráculo", icon: <ShieldAlert size={16} />, run: sim.resumeOracle, note: "" },
  { id: "liq", label: "Liquidar 50 %", icon: <Gavel size={16} />, run: sim.liquidate, note: "Banco Tabula paga la mitad de la deuda y recibe BTMF con un 2 % de bonus." },
];

export function SimulatedDemo() {
  const [s, setS] = useState<SimState>(initialState);
  const [done, setDone] = useState<string[]>([]);
  const [playing, setPlaying] = useState(false);
  const stateRef = useRef(s);
  stateRef.current = s;

  const exec = (step: Step, quiet = false) => {
    const r = step.run(stateRef.current);
    if (r.error) {
      if (!quiet) toast.error(r.error);
      return false;
    }
    stateRef.current = r.state;
    setS(r.state);
    setDone((d) => [...d, step.id]);
    if (!quiet) toast.success(step.label);
    return true;
  };

  const reset = () => {
    setS(initialState());
    stateRef.current = initialState();
    setDone([]);
  };

  // Demo automática: recorre los 9 pasos con pausa entre ellos
  useEffect(() => {
    if (!playing) return;
    const next = STEPS.find((st) => !done.includes(st.id));
    if (!next) {
      setPlaying(false);
      toast.success("Demo completada");
      return;
    }
    const t = setTimeout(() => {
      if (!exec(next, true)) setPlaying(false);
    }, 2500);
    return () => clearTimeout(t);
  }, [playing, done]); // eslint-disable-line react-hooks/exhaustive-deps

  const date = new Date(s.now * 1000).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--muted)]">Fecha simulada</div>
            <div className="font-semibold capitalize">{date}</div>
          </div>
          <div className="flex gap-2">
            <Button variant="gold" onClick={() => { reset(); setTimeout(() => setPlaying(true), 50); }} disabled={playing}>
              <Play size={16} /> Demo automática
            </Button>
            <Button variant="outline" onClick={() => { setPlaying(false); reset(); }}>
              <RotateCcw size={16} /> Reiniciar
            </Button>
          </div>
        </Card>
        <Card className="space-y-2">
          <CardTitle>Recorrido (también puedes hacerlo paso a paso)</CardTitle>
          {STEPS.map((st) => {
            const isDone = done.includes(st.id);
            return (
              <div key={st.id} className="flex items-start gap-3 rounded-xl border border-[var(--line)] p-3">
                <Button size="sm" variant={isDone ? "outline" : "default"} disabled={isDone || playing} onClick={() => exec(st)} className="w-48 justify-start">
                  {st.icon} {st.label}
                </Button>
                <p className="text-xs text-[var(--muted)]">{st.note}</p>
              </div>
            );
          })}
        </Card>
        <Card className="space-y-2 border-dashed">
          <CardTitle>Escenario teórico de liquidación (opcional)</CardTitle>
          <p className="text-xs text-[var(--muted)]">
            Fuera del recorrido principal. Para un monetario es muy improbable, pero muestra cómo actúa el umbral del 85 %.
            Hazlo tras el paso 3 o 4.
          </p>
          <div className="flex flex-wrap gap-2">
            {STRESS.map((st) => (
              <Button key={st.id} size="sm" variant="outline" disabled={playing} title={st.note}
                onClick={() => {
                  if (st.id === "max" && stateRef.current.creditLimit < 8_000_000) {
                    const n = { ...stateRef.current, creditLimit: 8_000_000, feesOwed: stateRef.current.feesOwed + 6_000 };
                    stateRef.current = n;
                    setS(n);
                  }
                  exec(st);
                }}>
                {st.icon} {st.label}
              </Button>
            ))}
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <PositionPanel
          p={{
            nav: s.nav,
            collateral: s.collateral,
            collateralValue: collateralValue(s),
            debt: s.debt,
            feesOwed: s.feesOwed,
            creditLimit: s.creditLimit,
            maxBorrow: maxBorrow(s),
            availableToBorrow: availableToBorrow(s),
            healthFactor: healthFactor(s),
            walletShares: s.walletShares,
            walletEur: s.walletEur,
            oracleSuspended: s.oracleSuspended,
          }}
        />
        <Card>
          <CardTitle>Ingresos de Banco Tabula en la simulación</CardTitle>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><div className="text-xs text-[var(--muted)]">Intereses devengados</div><div className="font-mono">{eur(s.bankInterest)}</div></div>
            <div><div className="text-xs text-[var(--muted)]">Comisiones cobradas</div><div className="font-mono">{eur(s.treasury)}</div></div>
          </div>
        </Card>
        <Card>
          <CardTitle>Registro de eventos (como los emitiría el contrato)</CardTitle>
          <ul className="mt-3 max-h-72 space-y-2 overflow-auto text-sm">
            {s.log.length === 0 && <li className="text-[var(--muted)]">Pulsa «Demo automática» o empieza por el paso 1.</li>}
            {s.log.map((l, i) => (
              <li key={i} className="flex gap-2">
                <span className={l.kind === "ok" ? "text-emerald-600" : l.kind === "warn" ? "text-amber-600" : l.kind === "bad" ? "text-red-600" : "text-sky-600"}>●</span>
                <span className="text-[var(--ink-soft)]">{l.msg}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
