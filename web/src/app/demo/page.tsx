"use client";

import { useState } from "react";
import { MonitorPlay, Link2, Zap } from "lucide-react";
import { StressCompare } from "@/components/demo/StressCompare";
import { SimulatedDemo } from "@/components/demo/SimulatedDemo";
import { OnchainDemo } from "@/components/demo/OnchainDemo";
import { cn } from "@/lib/utils";

export default function DemoPage() {
  const [tab, setTab] = useState<"stress" | "sim" | "chain">("stress");
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--magenta)]">Demo · Polygon</div>
        <h1 className="mt-2 text-3xl font-bold text-[var(--ink)]">Crédito 24/7 con colateral tokenizado</h1>
        <div className="tabula-line mt-3" />
        <p className="mt-4 max-w-3xl text-[var(--ink-soft)]">
          Una tesorería de empresa aporta participaciones de un fondo monetario tokenizado (en el piloto, EUTBL de Spiko; en la demo, el token de prueba BTMF) y dispone de euros un
          viernes por la tarde. La simulación reproduce las fórmulas del contrato; la pestaña on-chain opera con los
          contratos reales en Polygon Amoy desde tu billetera.
        </p>
      </div>
      <div className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-white p-1 shadow-sm">
        <TabBtn active={tab === "stress"} onClick={() => setTab("stress")}><Zap size={16} /> Estrés: bitcoin vs monetario</TabBtn>
        <TabBtn active={tab === "sim"} onClick={() => setTab("sim")}><MonitorPlay size={16} /> Simulación guiada</TabBtn>
        <TabBtn active={tab === "chain"} onClick={() => setTab("chain")}><Link2 size={16} /> On-chain (Polygon Amoy)</TabBtn>
      </div>
      {tab === "stress" ? <StressCompare /> : tab === "sim" ? <SimulatedDemo /> : <OnchainDemo />}
    </div>
  );
}

function TabBtn({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("flex items-center gap-2 rounded-lg px-4 py-2 text-sm", active ? "bg-[image:var(--grad-btn)] font-semibold text-white" : "text-[var(--ink-soft)] hover:bg-[var(--soft-2)]")}>
      {children}
    </button>
  );
}
