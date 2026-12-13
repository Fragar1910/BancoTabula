import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, Coins, Lock, Layers, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { PILOT } from "@/config/contracts";
import { pct } from "@/lib/utils";

const PARAMS = [
  { k: "LTV máximo", v: pct(PILOT.ltvBps) },
  { k: "Umbral de liquidación", v: pct(PILOT.liquidationThresholdBps) },
  { k: "Tipo al cliente", v: pct(PILOT.referenceRateBps + PILOT.spreadBps), h: "2,0 % coste de fondos + 1,5 % diferencial" },
  { k: "Comisión de apertura", v: pct(PILOT.originationFeeBps), h: "sobre el aumento del límite" },
  { k: "Custodia", v: pct(PILOT.custodyFeeBps), h: "anual sobre el colateral" },
  {
    k: "Oráculo NAV",
    v: `${PILOT.navHeartbeatHours} h (piloto) · ${PILOT.navHeartbeatDaysDemo} días (demo Amoy) · ${pct(PILOT.navMaxDeviationBps)}`,
    h: "caducidad y cortacircuitos",
  },
];

const REVENUE = [
  ["Comisión de apertura (0,20 % sobre 5 M€)", "10.000 €"],
  ["Diferencial (1,5 % sobre uso medio de 2 M€)", "30.000 €"],
  ["Custodia (0,05 % sobre 10 M€)", "5.000 €"],
];

const KPIS = [
  { k: "Minutos", v: "Hasta tener liquidez, frente a días o semanas" },
  { k: "24/7", v: "Frente a lunes a viernes con cortes" },
  { k: "~2 %", v: "El fondo sigue rindiendo mientras garantiza" },
  { k: "3 ingresos", v: "Diferencial, apertura y custodia" },
];

export default function Home() {
  return (
    <div>
      {/* HERO · portada del deck */}
      <section className="tabula-hero text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-[1.25fr_1fr] md:py-28">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              Capstone MERGE · DeFi e infraestructura on-chain institucional
            </div>
            <h1 className="mt-5 text-4xl font-bold leading-tight md:text-5xl">
              DeFi institucional, sin los riesgos de la DeFi abierta
            </h1>
            <div className="tabula-line mt-6 !w-40" />
            <p className="mt-6 max-w-xl text-lg text-white/85">
              Crédito 24/7 en euros para tesorerías de empresa, contra su fondo monetario tokenizado y sin venderlo. Red
              pública, acceso cerrado: el permiso viaja en el token.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/demo" className={buttonVariants({ size: "lg" })}>
                Iniciar demo <ArrowRight size={18} />
              </Link>
              <Link
                href="/arquitectura"
                className={buttonVariants({ size: "lg", variant: "outline", className: "!border-white/40 !bg-white/10 !text-white hover:!bg-white/20" })}
              >
                Ver arquitectura
              </Link>
            </div>
          </div>
          <div className="hidden md:block" />
        </div>
      </section>

      {/* EJEMPLO · un viernes a las 19:00 */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle kicker="01 · Contexto" title="Hoy el colateral está parado, cuesta dinero y se mueve en días, no en minutos" />
        <div className="tabula-dark rounded-2xl p-6 md:p-8">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--rose)]">
            Un viernes a las 19 h, una tesorería con 10 M€ en un monetario necesita 5 M€
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div>
              <div className="text-xl font-semibold">Hoy</div>
              <p className="mt-2 text-sm text-white/80">
                Reembolsa el fondo y cobra el lunes, o tira de una póliza negociada semanas antes.
              </p>
            </div>
            <div className="md:border-l md:border-white/20 md:pl-6">
              <div className="text-xl font-semibold">Con el fondo tokenizado como garantía</div>
              <p className="mt-2 text-sm text-white/80">
                Préstamo en minutos, sin vender el fondo, que sigue rindiendo al 2,2 %. Tres días de préstamo: unos 1.440 € de
                intereses.
              </p>
            </div>
          </div>
          <p className="mt-6 text-sm text-[var(--cyan)]">
            No está «roto» el pago: las transferencias instantáneas ya son 24/7. Falta que el activo y el dinero estén en el
            mismo libro.
          </p>
        </div>
      </section>

      {/* PROPUESTA */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <SectionTitle kicker="03 · Recomendación" title="Crédito 24/7 a tesorerías de empresa contra su fondo monetario tokenizado, sin venderlo" />
          <div className="grid gap-4 md:grid-cols-3">
            <Numbered n={1} title="Qué" icon={<Coins size={18} />}>
              Crédito en euros (EURe, regulado por MiCA) disponible 24/7 contra participaciones de un monetario: EUTBL de Spiko,
              ya tokenizado en Polygon.
            </Numbered>
            <Numbered n={2} title="Para quién" icon={<Clock size={18} />}>
              Tesorerías de empresa y clientes profesionales con importes altos y necesidad de caja fuera de horario.
            </Numbered>
            <Numbered n={3} title="Cómo" icon={<ShieldCheck size={18} />}>
              Pool con acceso restringido que opera el banco: whitelist con KYC, oráculo del NAV y ejecución automática de la
              garantía.
            </Numbered>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {KPIS.map((k) => (
              <div key={k.k} className="rounded-xl border border-[#d9ccf7] bg-[var(--lavender)] p-4">
                <div className="text-2xl font-bold text-[var(--ink)]">{k.k}</div>
                <div className="mt-1 text-sm text-[var(--ink-soft)]">{k.v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BANCO TABULA + INGRESOS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle kicker="Banco Tabula" title="Un banco mediano que se diferencia sin entrar en un consorcio" />
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <ul className="space-y-3 text-sm text-[var(--ink-soft)]">
              <Bullet icon={<Layers size={16} />}>Banco mediano en modernización, supervisado por el BCE, no sistémico.</Bullet>
              <Bullet icon={<TrendingUp size={16} />}>
                Fuerte en empresas y banca privada. Socio para el piloto: Spiko y su fondo monetario EUTBL (letras del Tesoro de
                la UE), ya tokenizado en Polygon.
              </Bullet>
              <Bullet icon={<Lock size={16} />}>
                Menos legado tecnológico que los grandes, sin un gran equipo cripto: controla KYC, crédito y custodia.
              </Bullet>
            </ul>
            <div className="mt-5 rounded-xl bg-[var(--soft)] p-4 text-xs text-[var(--muted)]">
              El nombre es un guiño a la criptografía: la <i>tabula recta</i> de Johannes Trithemius (Tritemio), la tabla de
              alfabetos desplazados que publicó en su <i>Polygraphia</i> (1518) y que está en el origen del cifrado
              polialfabético. El logo es esa tabla: una cuadrícula de 3 × 3.
            </div>
          </Card>
          <Card>
            <div className="text-sm font-semibold text-[var(--ink)]">Ingreso anual por cliente de 10 M€ (supuestos)</div>
            <div className="mt-4 space-y-2 text-sm">
              {REVENUE.map(([a, b]) => (
                <Row key={a} a={a} b={b} />
              ))}
              <div className="border-t border-[var(--line)] pt-3">
                <Row a="Total para Banco Tabula" b="45.000 €" hl />
              </div>
            </div>
            <p className="mt-4 text-xs text-[var(--muted)]">
              El test <code>test_RevenueModelExampleFromWord</code> del contrato reproduce exactamente esta cifra. Con 10
              clientes en el piloto, unos 450.000 €/año.
            </p>
          </Card>
        </div>
      </section>

      {/* PARÁMETROS */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <SectionTitle kicker="06 · Cómo funciona" title="Parámetros programados en los smart contracts" />
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {PARAMS.map((p, i) => (
              <div key={p.k} className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4">
                <div className="h-1 w-10 rounded-full" style={{ background: ["#3dd6fd", "#557bff", "#a34df0", "#d94ec5", "#f58aa5", "#9252e8"][i] }} />
                <div className="mt-3 text-xs uppercase tracking-wide text-[var(--muted)]">{p.k}</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[var(--ink)]">{p.v}</div>
                {p.h && <div className="mt-1 text-xs text-[var(--muted)]">{p.h}</div>}
              </div>
            ))}
          </div>
          <div className="tabula-dark mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div>
              <div className="text-lg font-semibold">No se trata de abrir la DeFi al banco.</div>
              <div className="text-white/80">Se trata de llevar la eficiencia on-chain a un perímetro que el banco pueda gobernar.</div>
            </div>
            <Link href="/demo" className={buttonVariants({ size: "lg" })}>
              Probar la demo <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Row({ a, b, hl }: { a: string; b: string; hl?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[var(--ink-soft)]">{a}</span>
      <span className={hl ? "tabula-grad-text text-lg font-bold" : "font-mono text-[var(--ink)]"}>{b}</span>
    </div>
  );
}

function Numbered({ n, title, icon, children }: { n: number; title: string; icon: React.ReactNode; children: React.ReactNode }) {
  const colors = ["#d94ec5", "#a34df0", "#557bff"];
  return (
    <div className="rounded-2xl border border-[#d9ccf7] bg-[var(--lavender)] p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-white" style={{ background: colors[n - 1] }}>
          {n}
        </span>
        <span className="text-lg font-semibold uppercase tracking-wide" style={{ color: colors[n - 1] }}>
          {title}
        </span>
        <span className="ml-auto text-[var(--muted)]">{icon}</span>
      </div>
      <p className="mt-3 text-sm text-[var(--ink-soft)]">{children}</p>
    </div>
  );
}

function Bullet({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 text-[var(--purple)]">{icon}</span>
      <span>{children}</span>
    </li>
  );
}
