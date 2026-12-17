# Arquitectura · Banco Tabula (reconstruida)

> Generado por `sdd:reverse-engineer` (fase 8) el 2026-12-13. Fuente visual original: `specs/diagramas/arquitectura.mmd`.
> Decisiones: `spec/adr/ADR-001…009`.

## C4 · Nivel 1: Contexto

```mermaid
flowchart LR
  T["Tesorería de empresa<br/>(prestatario)"] -->|billetera| SYS
  V["Visitante de la demo"] -->|navegador| SYS
  BT["Banco Tabula<br/>KYC · Riesgos · Tesorería · Guardia"] -->|roles on-chain| SYS
  G["Gestora (Spiko)<br/>publica el NAV, mint/burn"] -->|PUBLISHER / AGENT| SYS
  SYS["Sistema de crédito 24/7<br/>con colateral tokenizado"]
  SYS -->|lee y escribe| PL["Polygon PoS / Amoy"]
  SYS -.->|roadmap| CL["Chainlink NAVLink · Monerium EURe · KYT"]
```

## C4 · Nivel 2: Contenedores

| Contenedor | Tecnología | Responsabilidad | Despliegue |
|---|---|---|---|
| Web dApp | Next.js 16 (App Router, webpack), React 19, Tailwind 4, wagmi 2, viem 2, RainbowKit 2 | Landing, simulación, estrés y operativa on-chain | Vercel (root `web`) |
| Contratos de producto | Solidity 0.8.28, OpenZeppelin 5.4 | Registro KYC, token BTMF, oráculo NAV, pool de crédito | Polygon Amoy (80002) / Anvil (31337) |
| Contratos de demo | Solidity | EURd (grifo) y DemoOnboarding | solo testnet |
| Scripts de operación | Foundry scripts, bash, node | Despliegue, publicación del NAV, exportación de ABIs | máquina del operador |
| RPC | `polygon-amoy-bor-rpc.publicnode.com` (respaldo: `polygon-amoy.drpc.org`) (o `NEXT_PUBLIC_AMOY_RPC_URL`) | Lectura y envío de transacciones | público, sin SLA |

No hay backend, base de datos, indexador ni CI.

## C4 · Nivel 3: Componentes (contratos)

```mermaid
flowchart TB
  subgraph Producto
    IR[IdentityRegistry<br/>AGENT]
    TOK[MMFShareToken BTMF<br/>AGENT]
    ORA[NAVOracle<br/>PUBLISHER · GUARDIAN]
    POOL[CollateralLendingPool<br/>RISK · CREDIT · LENDER · LIQUIDATOR · GUARDIAN]
  end
  subgraph Demo
    EUR[EuroStablecoinMock EURd<br/>MINTER · faucet]
    DO[DemoOnboarding]
  end
  TOK -- isVerified --> IR
  POOL -- isVerified --> IR
  POOL -- getNAV / latestNAV --> ORA
  POOL -- transferFrom/transfer BTMF --> TOK
  POOL -- transfer EUR --> EUR
  DO -- registerIdentity --> IR
  DO -- mint --> TOK
  DO -- mint --> EUR
  DO -- setCreditLine --> POOL
```

## C4 · Nivel 3: Componentes (web)

| Componente | Depende de | Notas |
|---|---|---|
| `app/page.tsx` (landing) | `PILOT` | Parámetros copiados a mano (ANALYSIS §6) |
| `app/demo/page.tsx` | `StressCompare`, `SimulatedDemo`, `OnchainDemo` | Pestaña por defecto: estrés |
| `SimulatedDemo` | `lib/simulator.ts`, `PositionPanel` | Sin red (ADR-006) |
| `OnchainDemo` | wagmi, ABIs, `config/contracts.ts`, `useTx`, `PositionPanel`, `TxHistory` | Polling cada 8 s |
| `Web3Provider` | `lib/wagmi.ts` (RainbowKit `getDefaultConfig`) | SSR activado |
| `useTx` | wagmi, sonner, localStorage | Historial de 30 transacciones |

## Despliegue

```
forge test → Deploy.s.sol (Amoy) → deployments/80002.json → update-abi.sh → web/src/config + lib/contracts → git push → Vercel
                                     └─ PublishNAV.s.sol (antes de la demo, o heartbeat de 7 días)
```

## Riesgos arquitectónicos (de `findings/FINDINGS-REPORT.md`)

1. La identidad del pool caduca a los 365 días (F-02) y bloquea todo el colateral.
2. Roles concentrados en la clave del deployer (F-05).
3. Lógica duplicada entre la web y el contrato (F-08).
4. Oráculo de una fuente; `resume` reinicia la caducidad (F-04).
