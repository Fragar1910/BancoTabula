import * as React from "react";
import { cn } from "@/lib/utils";

/** Tarjeta clara con borde suave, como las cajas del deck de Banco Tabula. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(25,27,61,0.06)]", className)}
      {...props}
    />
  );
}

/** Etiqueta de sección en mayúsculas (violeta), como «05 · ARQUITECTURA» en las diapositivas. */
export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-xs font-bold uppercase tracking-[0.12em] text-[var(--purple)]", className)} {...props} />;
}

export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: "ok" | "warn" | "bad" }) {
  const color = tone === "bad" ? "text-red-600" : tone === "warn" ? "text-amber-600" : "text-[var(--ink)]";
  return (
    <div>
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className={cn("mt-1 font-mono text-xl font-semibold", color)}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-[var(--muted)]">{hint}</div>}
    </div>
  );
}

/** Título de sección del deck: etiqueta numerada, título en navy y línea degradada. */
export function SectionTitle({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <div className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--magenta)]">{kicker}</div>
      <h2 className="mt-2 text-2xl font-bold text-[var(--ink)] md:text-3xl">{title}</h2>
      <div className="tabula-line mt-3" />
      {children && <p className="mt-4 max-w-3xl text-[var(--ink-soft)]">{children}</p>}
    </div>
  );
}
