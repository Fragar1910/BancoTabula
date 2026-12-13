import { Card, CardTitle } from "@/components/ui/card";

const CONTRACTS = [
  ["IdentityRegistry", "Whitelist KYC/KYB de Banco Tabula (país, tipo de inversor, caducidad). La consultan token y pool."],
  ["MMFShareToken (BTMF)", "Token de prueba que representa el fondo EUTBL de Spiko (en el piloto se usa el EUTBL real en Polygon). ERC-20 restringido al estilo ERC-3643: solo verificados, congelar, transferencia forzada, pausa."],
  ["NAVOracle", "NAV diario publicado por Spiko (gestora del fondo). Caduca a las 24 h y se suspende si salta más de un 0,5 % hasta que el guardián lo revise."],
  ["CollateralLendingPool", "Crédito 24/7: LTV 80 %, umbral 85 %, tipo 2,0 % + 1,5 %, apertura 0,20 %, custodia 0,05 %, liquidación por el banco con bonus 2 %."],
  ["EuroStablecoinMock (EURd)", "Euro de prueba para Amoy. En producción, EURe de Monerium (Circle no emite EURC en Polygon PoS)."],
  ["DemoOnboarding", "Solo testnet: alta exprés del visitante (KYC, 10.000 BTMF y línea de 5.000 €)."],
];

const ROLES = [
  ["AGENT_ROLE", "Onboarding KYC de Banco Tabula y agente de transferencias del fondo (Spiko)"],
  ["PUBLISHER_ROLE / GUARDIAN_ROLE", "Spiko publica el NAV · Riesgos revisa y reanuda o pausa"],
  ["CREDIT_ROLE / RISK_ROLE", "Concede líneas · ajusta LTV, umbral y tarifas con límites en código"],
  ["LENDER_ROLE / LIQUIDATOR_ROLE", "Tesorería del banco aporta liquidez y ejecuta la prenda"],
];

export default function Arquitectura() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--magenta)]">05 · Arquitectura</div>
        <h1 className="mt-2 text-3xl font-bold text-[var(--ink)]">Red pública, acceso cerrado: el permiso viaja en el token</h1>
        <div className="tabula-line mt-3" />
        <p className="mt-4 max-w-3xl text-[var(--ink-soft)]">
          Arquitectura híbrida: una capa de liquidación on-chain (token, pool y pata de efectivo en Polygon) y una capa de
          confianza permisionada que controla Banco Tabula (identidad, KYT, crédito, custodia de claves).
        </p>
      </div>
      <Card className="overflow-x-auto bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/diagramas/arquitectura.svg" alt="Diagrama de arquitectura" className="min-w-[900px]" />
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardTitle>Contratos</CardTitle>
          <dl className="mt-3 space-y-3 text-sm">
            {CONTRACTS.map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[var(--brand)]">{k}</dt>
                <dd className="text-[var(--ink-soft)]">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardTitle>Roles (AccessControl)</CardTitle>
          <dl className="mt-3 space-y-3 text-sm">
            {ROLES.map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[var(--gold)]">{k}</dt>
                <dd className="text-[var(--ink-soft)]">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
      <Card className="overflow-x-auto bg-white">
        <CardTitle className="mb-3">Flujo de crédito y liquidación</CardTitle>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/diagramas/flujo-credito.svg" alt="Diagrama de secuencia del crédito" className="min-w-[900px]" />
      </Card>
      <Card className="overflow-x-auto bg-white">
        <CardTitle className="mb-3">Estados de una posición</CardTitle>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/diagramas/estados-posicion.svg" alt="Diagrama de estados de la posición" className="mx-auto max-w-3xl" />
      </Card>
    </div>
  );
}
