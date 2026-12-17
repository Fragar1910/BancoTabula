# Especificación · Demo de crédito 24/7 con fondo monetario tokenizado (Banco Tabula)

Capstone MERGE Institute × Tritemius · «DeFi e infraestructura on-chain institucional» · versión 0.1 (05/12/2026)

> Banco Tabula es una entidad ficticia. Las tarifas son supuestos del Word de estrategia (sección 7) y se ajustan con el equipo.

## 1. Objetivo

Demostrar en Polygon (testnet Amoy) el caso ganador del A2 (nota 4,1): una tesorería de empresa aporta participaciones
tokenizadas de un fondo monetario en euros como colateral y obtiene un préstamo en stablecoin euro en minutos, a cualquier
hora, sin vender el fondo. La demo se presenta el 15/12/2026 desde una web pública (Vercel) con botón de demo y conexión
de billeteras.

## 2. Hipótesis de negocio: Banco Tabula

- Banco mediano en modernización, supervisado por el BCE y no sistémico.
- Fuerte en empresas y banca privada.
- Socio para el piloto (10/12/2026): Spiko, con su fondo monetario EUTBL (Spiko EU T-Bills Money Market Fund), ya emitido en Polygon. En la demo de Amoy el fondo se representa con el token de prueba BTMF; en el piloto se acepta el EUTBL real.
- Menos legado tecnológico que los grandes, pero menos recursos y sin un gran equipo cripto.
- Quiere diferenciarse sin entrar en un consorcio: controla KYC, crédito y custodia, y usa una red pública con acceso restringido.

## 3. Alcance

| Incluido | Fuera de alcance (roadmap) |
|---|---|
| Token del fondo con whitelist (ERC-3643 simplificado) | ONCHAINID y ModularCompliance de T-REX completo |
| Pool de crédito permisionado con LTV, umbral, intereses y comisiones | Liquidez de terceros / vault con comisión de curador |
| Oráculo NAV con caducidad y cortacircuitos | Varias fuentes (Chainlink NAVLink/SmartData) y mediana |
| Liquidación por el banco con bonus | Subastas o liquidadores externos; swap de emergencia (AMM GridForge) |
| Stablecoin euro de prueba (EURd) | EURe de Monerium en Polygon PoS mainnet |
| Onboarding exprés para visitantes (solo testnet) | Integración KYT por API (dos proveedores), Travel Rule |
| Web Next.js + RainbowKit, simulación y modo on-chain | Cuentas inteligentes ERC-4337 / EIP-7702 |

## 4. Parámetros del piloto

| Parámetro | Valor | Dónde |
|---|---|---|
| LTV máximo | 80 % (8.000 bps) | `RiskParams.ltvBps` |
| Umbral de liquidación | 85 % (8.500 bps) | `RiskParams.liquidationThresholdBps` |
| Bonus de liquidación | 2 % | `RiskParams.liquidationBonusBps` |
| Close factor | 50 % por llamada | `RiskParams.closeFactorBps` |
| Coste de fondos | 2,0 % anual | `FeeParams.referenceRateBps` |
| Diferencial (margen) | 1,5 % anual → tipo al cliente 3,5 % | `FeeParams.spreadBps` |
| Comisión de apertura | 0,20 % sobre el aumento del límite | `FeeParams.originationFeeBps` |
| Comisión de custodia | 0,05 % anual sobre el valor del colateral | `FeeParams.custodyFeeBps` |
| Caducidad del NAV | 24 h en el piloto (7 días en Amoy) | `NAVOracle.heartbeat` |
| Cortacircuitos del NAV | salto > 0,5 % suspende el oráculo | `NAVOracle.maxDeviationBps` |

Límites en código (`_setRisk`, `_setFees`): LTV < umbral < 100 %, umbral × (1 + bonus) < 100 %, coste de fondos ≤ 20 %,
diferencial ≤ 10 %, apertura ≤ 2 %, custodia ≤ 1 %.

## 5. Contratos (`web3/src`)

| Contrato | Responsabilidad | Origen en GridForge (Anchor) |
|---|---|---|
| `IdentityRegistry` | Whitelist KYC/KYB: país, tipo de inversor, caducidad | `gridforge-roles` |
| `MMFShareToken` (BTMF) | Participaciones del fondo; solo verificados; `freeze`, `forcedTransfer`, `pause`, `mint`/`burn` del agente; `canTransfer` | `gridforge-vault` |
| `NAVOracle` | NAV 18 decimales; `getNAV()` revierte si está caducado o suspendido; `resume()` del guardián | `update_oracle` |
| `CollateralLendingPool` | Línea de crédito, colateral, préstamo, devengo, cobro de comisiones, liquidación, pausa | `gridforge-lending` |
| `EuroStablecoinMock` (EURd) | Euro de prueba con grifo (1.000 EURd/día) | — |
| `demo/DemoOnboarding` | Alta exprés del visitante (solo testnet) | — |

### 5.1 Fórmulas

- Valor del colateral = participaciones × NAV.
- Disposición permitida si `deuda + comisiones ≤ valor × 80 %` y `deuda ≤ línea`.
- Interés simple por segundo: `deuda × (2,0 % + 1,5 %) × Δt / año` → se suma a la deuda (va al pool).
- Custodia: `valor colateral × 0,05 % × Δt / año` → se suma a `feesOwed` (va a tesorería).
- Factor de salud = `valor × 85 % / (deuda + comisiones)`; liquidable si < 1.
- Liquidación: el banco paga hasta el 50 % de las obligaciones y recibe `pagado × 1,02 / NAV` participaciones.
- Devolución: primero comisiones (a `treasury`), después deuda (al pool).

### 5.2 Invariantes (cubiertos por tests)

1. Nadie sin KYC vigente puede recibir BTMF, abrir línea, aportar ni disponer.
2. Tras cualquier `borrow`, `deuda + comisiones ≤ 80 %` del valor (test fuzz, 256 ejecuciones).
3. No se presta ni se retira colateral con un NAV caducado o con el oráculo suspendido.
4. Una posición sana (HF ≥ 1) no se puede liquidar; tras liquidar el 50 % la posición vuelve a estar sana.
5. El ejemplo del Word (10 M€, línea 5 M€, uso medio 2 M€, un año) da exactamente 45.000 € para el banco.
6. La pausa bloquea préstamos y retiradas, pero no devoluciones.

### 5.3 Roles (OpenZeppelin AccessControl)

| Rol | Contrato | Quién en Banco Tabula |
|---|---|---|
| `AGENT_ROLE` | IdentityRegistry, MMFShareToken | Onboarding KYC / agente de transferencias de la gestora |
| `PUBLISHER_ROLE` | NAVOracle | Spiko (gestora) o el administrador del fondo |
| `GUARDIAN_ROLE` | NAVOracle, Pool | Riesgos, guardia 24/7 (DORA) |
| `CREDIT_ROLE` | Pool | Admisión de riesgos (concede líneas) |
| `RISK_ROLE` | Pool | Comité de riesgos (LTV, tarifas) |
| `LENDER_ROLE` | Pool | Tesorería del banco (liquidez) |
| `LIQUIDATOR_ROLE` | Pool | Tesorería del banco (ejecución de la prenda) |

En producción las claves de estos roles viven en custodia MPC/HSM y los cambios de parámetros pasan por un timelock.

## 6. Web (`web/`)

- Next.js 16 (App Router) + Tailwind 4 + wagmi 2 + viem + RainbowKit (mismo stack que el proyecto de trazabilidad de baterías).
- Páginas: `/` (propuesta de valor y parámetros), `/demo` (botón «Demo automática» + pasos manuales; pestaña on-chain), `/arquitectura` (diagramas).
- Simulación: `src/lib/simulator.ts` replica las fórmulas del contrato, para presentar sin red.
- On-chain: alta exprés, aportar, disponer, grifo EURd, devolver todo y retirar; lee `positionOf`, saldos y NAV cada 8 s.
- Redes: Polygon Amoy (80002) y Anvil (31337).

## 7. Diagramas (`specs/diagramas`)

- `arquitectura.mmd/.svg/.png`: capas off-chain (Banco Tabula), on-chain (Polygon) y web.
- `flujo-credito.mmd/.svg/.png`: secuencia del crédito un viernes a las 19:00 y la rama de liquidación.
- `estados-posicion.mmd/.svg/.png`: ciclo de vida de una posición.

Para regenerar: `npx @mermaid-js/mermaid-cli -i arquitectura.mmd -o arquitectura.png -s 2 -b "#0a1628"`.

## 8. Relación con los riesgos (sección 08 del análisis de riesgos)

| Riesgo | Control en la demo |
|---|---|
| Smart contract | OpenZeppelin 5, ReentrancyGuard, límites de parámetros, 31 tests (incluye fuzz); auditoría externa en el piloto |
| Oráculo del NAV | Caducidad + cortacircuitos 0,5 % + revisión humana (`resume`) |
| Crimen financiero | Whitelist en token y pool; baja inmediata con `removeIdentity`; congelación |
| Liquidez fin de semana | LTV 80/85, close factor 50 %, banco como liquidador de último recurso |
| Operacional (DORA) | Pausa de emergencia en token y pool; roles separados |
| Prenda legal | `forcedTransfer` del agente para ejecutar fuera de cadena si el juez lo ordena |

## 9. Plan de despliegue

1. `cd web3 && cp .env.example .env` (clave solo de testnet, POL del faucet de Polygon).
2. `forge test -vv` (31 tests).
3. `forge script script/Deploy.s.sol:Deploy --rpc-url amoy --broadcast --verify`.
4. `./update-abi.sh 80002` → copia ABIs y direcciones a la web.
5. `cd ../web && npm install && npm run dev`; en Vercel: Root Directory `web`, variable `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`.
6. Antes de la presentación: `PublishNAV.s.sol` para tener el NAV fresco (o heartbeat de 7 días).
