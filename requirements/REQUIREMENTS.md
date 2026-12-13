# Requisitos · Banco Tabula — Crédito 24/7 con fondo monetario tokenizado

> Generado por `sdd:import` el 2026-12-13 desde `specs/SPEC.md` v0.1 (05/12/2026) y `specs/diagramas/*.mmd`.
> Idioma: español; las sentencias EARS están en inglés (formato estándar).
> Todos los requisitos llevan `[IMPORTED]` y su línea de origen (`SPEC.md:Lnn`).
> Prioridad: **Critical**, **High**, **Medium** o **Low**. El roadmap tiene estado **planned** (Won't en esta versión).

## 0. Contexto (no son requisitos)

- **Objetivo (SPEC.md:L7-12).** Demostrar en Polygon Amoy que una tesorería de empresa aporta participaciones tokenizadas de un fondo monetario en euros como colateral y obtiene un préstamo en stablecoin euro en minutos, a cualquier hora y sin vender el fondo. La demo pública (Vercel) se presenta el 15/12/2026.
- **Hipótesis de negocio (SPEC.md:L14-20).** Banco Tabula es un banco mediano ficticio, supervisado por el BCE, fuerte en empresas y banca privada, y sin gran equipo cripto. Su socio piloto es Spiko (fondo EUTBL, ya emitido en Polygon); en Amoy el fondo se representa con BTMF. El banco controla KYC, crédito y custodia, y opera sobre una red pública con acceso restringido.

### Actores

| Actor | Rol on-chain | Origen |
|---|---|---|
| Tesorería de empresa (prestatario) | dirección verificada | SPEC.md:L8, flujo-credito.mmd |
| Onboarding KYC / agente de transferencias | `AGENT_ROLE` | SPEC.md:L86 |
| Gestora (Spiko) / administrador del fondo | `PUBLISHER_ROLE` | SPEC.md:L87 |
| Riesgos, guardia 24/7 (DORA) | `GUARDIAN_ROLE` | SPEC.md:L88 |
| Admisión de riesgos | `CREDIT_ROLE` | SPEC.md:L89 |
| Comité de riesgos | `RISK_ROLE` | SPEC.md:L90 |
| Tesorería del banco (liquidez) | `LENDER_ROLE` | SPEC.md:L91 |
| Tesorería del banco (ejecución de la prenda) | `LIQUIDATOR_ROLE` | SPEC.md:L92 |
| Visitante de la demo | ninguno (alta exprés en testnet) | SPEC.md:L31, L61 |

---

## 1. Identidad y KYC (`IdentityRegistry`)

### REQ-KYC-001: Registro de identidad [IMPORTED]
> WHEN an account with `AGENT_ROLE` registers an identity THE IdentityRegistry SHALL store, for that address, its country, investor type and KYC expiry date.
- **Source:** SPEC.md:L56, L86 · **Priority:** Critical

### REQ-KYC-002: Verificación vigente [IMPORTED]
> THE IdentityRegistry SHALL report an address as verified only while it is registered and its KYC expiry date has not passed.
- **Source:** SPEC.md:L56, L75 · estados-posicion.mmd (`Verificada → SinKYC: KYC caducado`) · **Priority:** Critical

### REQ-KYC-003: Baja inmediata [IMPORTED]
> WHEN an account with `AGENT_ROLE` calls `removeIdentity` for an address THE IdentityRegistry SHALL stop reporting that address as verified immediately.
- **Source:** SPEC.md:L118 · estados-posicion.mmd · **Priority:** High

---

## 2. Token del fondo (`MMFShareToken`, BTMF)

### REQ-TOKEN-001: Solo receptores verificados [IMPORTED]
> IF the receiver of a transfer or mint is not verified in the IdentityRegistry THEN THE token SHALL reject the operation.
- **Source:** SPEC.md:L26, L57, L75 · **Priority:** Critical

### REQ-TOKEN-002: Emisión y amortización por el agente [IMPORTED]
> THE token SHALL allow `mint` and `burn` only to accounts with `AGENT_ROLE`.
- **Source:** SPEC.md:L57 · arquitectura.mmd (`mint / burn tras suscripción y reembolso`) · **Priority:** High

### REQ-TOKEN-003: Congelación [IMPORTED]
> WHILE an address is frozen THE token SHALL reject transfers initiated from that address.
- **Source:** SPEC.md:L57, L118 · **Priority:** High

### REQ-TOKEN-004: Transferencia forzosa (ejecución de la prenda) [IMPORTED]
> WHEN an account with `AGENT_ROLE` calls `forcedTransfer` THE token SHALL move the shares between the given addresses without the holder's signature.
- **Source:** SPEC.md:L57, L121 · **Priority:** High
- **Note:** SPEC.md no dice si `forcedTransfer` ignora la congelación o la pausa. Queda pendiente de `reverse-engineer`.

### REQ-TOKEN-005: Pausa del token [IMPORTED]
> WHILE the token is paused THE token SHALL reject transfers.
- **Source:** SPEC.md:L57, L120 · **Priority:** High

### REQ-TOKEN-006: Comprobación previa [IMPORTED]
> THE token SHALL expose `canTransfer` so that clients can check whether a transfer would be accepted before submitting it.
- **Source:** SPEC.md:L57 · **Priority:** Medium

---

## 3. Oráculo del NAV (`NAVOracle`)

### REQ-ORACLE-001: Publicación del NAV [IMPORTED]
> THE NAVOracle SHALL accept NAV updates, expressed with 18 decimals, only from accounts with `PUBLISHER_ROLE`.
- **Source:** SPEC.md:L58, L87 · arquitectura.mmd (`publica NAV diario`) · **Priority:** Critical

### REQ-ORACLE-002: Caducidad (heartbeat) [IMPORTED]
> IF the time since the last NAV update exceeds `heartbeat` THEN `getNAV()` SHALL revert.
- **Source:** SPEC.md:L46, L58 · **Priority:** Critical

### REQ-ORACLE-003: Cortacircuitos [IMPORTED]
> IF a new NAV deviates from the previous NAV by more than `maxDeviationBps` (50 bps) THEN THE NAVOracle SHALL enter the suspended state and emit `CircuitBreakerTripped`.
- **Source:** SPEC.md:L47, L117 · flujo-credito.mmd · **Priority:** Critical

### REQ-ORACLE-004: NAV suspendido no utilizable [IMPORTED]
> WHILE the NAVOracle is suspended `getNAV()` SHALL revert.
- **Source:** SPEC.md:L58 · **Priority:** Critical

### REQ-ORACLE-005: Reanudación con revisión humana [IMPORTED]
> WHEN an account with `GUARDIAN_ROLE` calls `resume()` THE NAVOracle SHALL leave the suspended state.
- **Source:** SPEC.md:L58, L88, L117 · **Priority:** High

### REQ-ORACLE-006: Heartbeat por entorno [IMPORTED]
> THE deployment SHALL configure `heartbeat` as 24 h in the pilot and as 7 days on Amoy.
- **Source:** SPEC.md:L46, L130 · **Priority:** Medium

---

## 4. Crédito con colateral (`CollateralLendingPool`)

### REQ-CREDIT-001: Concesión de línea [IMPORTED]
> WHEN an account with `CREDIT_ROLE` sets a credit line for a borrower THE pool SHALL record the limit, and SHALL reject it IF the borrower is not verified.
- **Source:** SPEC.md:L59, L75, L89 · **Priority:** Critical

### REQ-CREDIT-002: Aportación de colateral [IMPORTED]
> IF a borrower who is not verified calls `depositCollateral` THEN THE pool SHALL reject the deposit; otherwise THE pool SHALL transfer the BTMF shares from the borrower into custody.
- **Source:** SPEC.md:L75 · flujo-credito.mmd (pasos 4-7) · **Priority:** Critical

### REQ-CREDIT-003: Valoración del colateral [IMPORTED]
> THE pool SHALL value collateral as shares × NAV, using the current `getNAV()`.
- **Source:** SPEC.md:L65 · **Priority:** Critical

### REQ-CREDIT-004: Límite LTV en la disposición [IMPORTED]
> WHEN a verified borrower calls `borrow` THE pool SHALL reject the operation IF debt + feesOwed after the operation would exceed collateral value × `ltvBps` (8 000 bps).
- **Source:** SPEC.md:L38, L66, L76 · **Priority:** Critical

### REQ-CREDIT-005: Límite de la línea [IMPORTED]
> WHEN a verified borrower calls `borrow` THE pool SHALL reject the operation IF the resulting debt would exceed the borrower's credit line.
- **Source:** SPEC.md:L66 · **Priority:** Critical

### REQ-CREDIT-006: NAV válido para operar [IMPORTED]
> IF the NAV is stale or the oracle is suspended THEN THE pool SHALL reject `borrow` and `withdrawCollateral`.
- **Source:** SPEC.md:L77 · **Priority:** Critical

### REQ-CREDIT-007: Orden de aplicación de la devolución [IMPORTED]
> WHEN `repay` is called THE pool SHALL apply the payment first to feesOwed (transferred to `treasury`) and then to debt (returned to the pool).
- **Source:** SPEC.md:L71 · **Priority:** High

### REQ-CREDIT-008: Retirada de colateral [IMPORTED]
> WHEN a verified borrower calls `withdrawCollateral` THE pool SHALL return the requested shares, subject to REQ-CREDIT-006.
- **Source:** SPEC.md:L77 · estados-posicion.mmd · **Priority:** Critical
- **Note:** SPEC.md no indica si la retirada debe mantener el LTV ≤ 80 %. Queda pendiente de `reverse-engineer`.

### REQ-CREDIT-009: Liquidez del pool [IMPORTED]
> THE pool SHALL allow only accounts with `LENDER_ROLE` to supply and withdraw euro liquidity.
- **Source:** SPEC.md:L91 · **Priority:** Medium

### REQ-CREDIT-010: Operativa 24/7 [IMPORTED]
> THE pool SHALL accept collateral deposits and borrowings at any time, without business-hour restrictions.
- **Source:** SPEC.md:L8-10 · flujo-credito.mmd (`Viernes 19:00 · T2 cerrado`) · **Priority:** High

---

## 5. Intereses y comisiones

### REQ-FEE-001: Devengo de intereses [IMPORTED]
> WHILE a position has debt THE pool SHALL accrue simple interest per second as debt × (`referenceRateBps` + `spreadBps`) × Δt / year, and SHALL add it to the debt.
- **Source:** SPEC.md:L42-43, L67 · **Priority:** Critical

### REQ-FEE-002: Comisión de custodia [IMPORTED]
> WHILE a position has collateral THE pool SHALL accrue a custody fee of collateral value × `custodyFeeBps` × Δt / year, and SHALL add it to feesOwed.
- **Source:** SPEC.md:L45, L68 · **Priority:** High

### REQ-FEE-003: Comisión de apertura [IMPORTED]
> WHEN a credit line is increased THE pool SHALL charge an origination fee of `originationFeeBps` (0,20 %) on the increase.
- **Source:** SPEC.md:L44 · flujo-credito.mmd (paso 2) · **Priority:** High

### REQ-FEE-004: Destino de las comisiones [IMPORTED]
> THE pool SHALL send collected fees (origination and custody) to `treasury`, and interest to the pool.
- **Source:** SPEC.md:L67-68, L71 · **Priority:** High

---

## 6. Liquidación

### REQ-LIQ-001: Factor de salud [IMPORTED]
> THE pool SHALL compute the health factor as collateral value × `liquidationThresholdBps` (85 %) / (debt + feesOwed).
- **Source:** SPEC.md:L39, L69 · **Priority:** Critical

### REQ-LIQ-002: Condición y permiso de liquidación [IMPORTED]
> IF the caller lacks `LIQUIDATOR_ROLE` OR the position's health factor is ≥ 1 THEN THE pool SHALL reject `liquidate`.
- **Source:** SPEC.md:L69, L78, L92 · **Priority:** Critical

### REQ-LIQ-003: Close factor [IMPORTED]
> WHEN a liquidation is executed THE pool SHALL accept repayment of at most `closeFactorBps` (50 %) of the position's obligations per call.
- **Source:** SPEC.md:L41, L70 · **Priority:** High

### REQ-LIQ-004: Bonus de liquidación [IMPORTED]
> WHEN a liquidation is executed THE pool SHALL transfer to the liquidator paid × (1 + `liquidationBonusBps`) / NAV shares of collateral.
- **Source:** SPEC.md:L40, L70 · **Priority:** High

### REQ-LIQ-005: Posición sana tras liquidar [IMPORTED]
> WHEN 50 % of a liquidatable position's obligations is repaid via `liquidate` THE position SHALL become healthy (HF ≥ 1).
- **Source:** SPEC.md:L78 · estados-posicion.mmd (`Liquidable → Endeudada`) · **Priority:** High

---

## 7. Parámetros de riesgo

### REQ-RISK-001: Gobierno de parámetros [IMPORTED]
> THE pool SHALL allow only accounts with `RISK_ROLE` to change `RiskParams` and `FeeParams`.
- **Source:** SPEC.md:L90 · **Priority:** Critical

### REQ-RISK-002: Límites de riesgo [IMPORTED]
> IF new `RiskParams` do not satisfy LTV < threshold < 100 % and threshold × (1 + bonus) < 100 % THEN THE pool SHALL reject them.
- **Source:** SPEC.md:L49 · **Priority:** Critical

### REQ-RISK-003: Límites de tarifas [IMPORTED]
> IF new `FeeParams` exceed cost of funds 20 %, spread 10 %, origination 2 % or custody 1 % THEN THE pool SHALL reject them.
- **Source:** SPEC.md:L49-50 · **Priority:** High

### REQ-RISK-004: Valores del piloto [IMPORTED]
> THE deployment SHALL initialise LTV 80 %, threshold 85 %, bonus 2 %, close factor 50 %, cost of funds 2,0 %, spread 1,5 %, origination 0,20 %, custody 0,05 %, and NAV max deviation 0,5 %.
- **Source:** SPEC.md:L36-47 · **Priority:** High

---

## 8. Operación y roles

### REQ-OPS-001: Pausa de emergencia del pool [IMPORTED]
> WHILE the pool is paused by an account with `GUARDIAN_ROLE` THE pool SHALL reject `borrow` and `withdrawCollateral` and SHALL keep accepting `repay`.
- **Source:** SPEC.md:L80, L88, L120 · **Priority:** Critical
- **Note:** SPEC.md no dice si la pausa bloquea `depositCollateral`. Queda pendiente de `reverse-engineer` y `reconcile`.

### REQ-OPS-002: Separación de roles [IMPORTED]
> THE contracts SHALL enforce the seven roles of §5.3 (`AGENT`, `PUBLISHER`, `GUARDIAN`, `CREDIT`, `RISK`, `LENDER`, `LIQUIDATOR`) through OpenZeppelin AccessControl.
- **Source:** SPEC.md:L82-92, L120 · **Priority:** High

---

## 9. Utilidades de la demo (solo testnet)

### REQ-DEMO-001: Grifo de EURd [IMPORTED]
> THE EuroStablecoinMock SHALL let any address claim up to 1 000 EURd per day.
- **Source:** SPEC.md:L30, L60 · **Priority:** Medium

### REQ-DEMO-002: Alta exprés del visitante [IMPORTED]
> WHEN a visitor requests express onboarding THE DemoOnboarding contract SHALL prepare the visitor's address so it can run the credit flow, and SHALL be deployed only on testnets.
- **Source:** SPEC.md:L31, L61 · **Priority:** Medium
- **Note:** SPEC.md no detalla qué concede el alta (identidad, línea, BTMF). Queda pendiente de `reverse-engineer`.

---

## 10. Web (`web/`)

### REQ-WEB-001: Páginas [IMPORTED]
> THE web SHALL provide `/` (value proposition and parameters), `/demo` («Demo automática» button, manual steps and an on-chain tab) and `/arquitectura` (diagrams).
- **Source:** SPEC.md:L99 · **Priority:** High

### REQ-WEB-002: Simulación sin red [IMPORTED]
> THE web SHALL simulate the credit flow in the browser with the same formulas as the contract (`src/lib/simulator.ts`), without needing a network.
- **Source:** SPEC.md:L100 · arquitectura.mmd · **Priority:** High

### REQ-WEB-003: Modo on-chain [IMPORTED]
> WHEN a wallet is connected on a supported network THE web SHALL let the user perform express onboarding, deposit, borrow, EURd faucet, repay all and withdraw.
- **Source:** SPEC.md:L101 · **Priority:** High

### REQ-WEB-004: Refresco de la posición [IMPORTED]
> WHILE the on-chain tab is open THE web SHALL read `positionOf`, balances and NAV every 8 s.
- **Source:** SPEC.md:L101 · **Priority:** Medium

### REQ-WEB-005: Billeteras y redes [IMPORTED]
> THE web SHALL connect wallets through RainbowKit and SHALL support Polygon Amoy (80002) and Anvil (31337).
- **Source:** SPEC.md:L98, L102 · **Priority:** High

### REQ-WEB-006: Publicación [IMPORTED]
> THE web SHALL be publicly deployed on Vercel (root directory `web`) for the presentation on 15/12/2026.
- **Source:** SPEC.md:L11-12, L129 · **Priority:** High

---

## 11. Requisitos no funcionales

Los escenarios de calidad y los criterios de verificación están en `spec/nfr.md`.

| ID | Requisito (EARS) | Origen | Prioridad | Estado |
|---|---|---|---|---|
| REQ-NFR-SEC-001 | THE contracts SHALL build on OpenZeppelin 5 and protect state-changing pool functions with ReentrancyGuard. | SPEC.md:L116 | Critical | active |
| REQ-NFR-SEC-002 | THE contract test suite SHALL cover the invariants INV-001…006, including a fuzz test of ≥ 256 runs for INV-002. | SPEC.md:L73-80, L116 | Critical | active |
| REQ-NFR-SEC-003 | THE contracts SHALL undergo an external security audit before the pilot. | SPEC.md:L116 | High | planned |
| REQ-NFR-SEC-004 | THE production role keys SHALL be held in MPC/HSM custody. | SPEC.md:L94 · arquitectura.mmd | High | planned |
| REQ-NFR-SEC-005 | THE production parameter changes SHALL pass through a timelock. | SPEC.md:L94 | High | planned |
| REQ-NFR-CMP-001 | THE system SHALL prevent unverified addresses from holding BTMF or using the pool (anti-financial-crime). | SPEC.md:L118 | Critical | active |
| REQ-NFR-CMP-002 | THE system SHALL provide an emergency pause on token and pool and segregated roles, with a 24/7 guardian (DORA). | SPEC.md:L88, L120 | Critical | active |
| REQ-NFR-CMP-003 | THE system SHALL operate on a public network with restricted access controlled by the bank (no consortium). | SPEC.md:L19 | High | active |
| REQ-NFR-LIQ-001 | THE bank SHALL act as liquidator of last resort, with LTV 80/85 and close factor 50 % absorbing weekend NAV moves. | SPEC.md:L119 | High | active |
| REQ-NFR-AVL-001 | THE credit flow SHALL be available 24/7 and complete within minutes. | SPEC.md:L8-10 | High | active |
| REQ-NFR-DEP-001 | THE deployment SHALL be reproducible following §9 (env, tests, deploy script, ABI export, Vercel, NAV refresh). | SPEC.md:L123-130 | Medium | active |

---

## 12. Roadmap (fuera de alcance, estado planned)

| ID | Elemento | Sustituye en la demo a | Origen |
|---|---|---|---|
| REQ-RM-001 | ONCHAINID y ModularCompliance de T-REX completo | ERC-3643 simplificado (REQ-TOKEN-*) | SPEC.md:L26 |
| REQ-RM-002 | Liquidez de terceros / vault con comisión de curador | Liquidez solo del banco (REQ-CREDIT-009) | SPEC.md:L27 |
| REQ-RM-003 | Varias fuentes de NAV (Chainlink NAVLink/SmartData) con mediana | Oráculo de una fuente (REQ-ORACLE-*) | SPEC.md:L28 |
| REQ-RM-004 | Subastas o liquidadores externos; swap de emergencia (AMM GridForge) | Banco como liquidador (REQ-LIQ-002) | SPEC.md:L29 |
| REQ-RM-005 | EURe de Monerium en Polygon PoS mainnet; EUTBL real de Spiko | EURd y BTMF de prueba | SPEC.md:L17, L30 |
| REQ-RM-006 | Integración KYT por API (dos proveedores) y Travel Rule | Whitelist manual (REQ-KYC-*) | SPEC.md:L31 · arquitectura.mmd |
| REQ-RM-007 | Cuentas inteligentes ERC-4337 / EIP-7702 | Billeteras EOA vía RainbowKit | SPEC.md:L32 |

---

## Resumen

| Grupo | Nº | Critical | High | Medium |
|---|---|---|---|---|
| KYC | 3 | 2 | 1 | 0 |
| TOKEN | 6 | 1 | 4 | 1 |
| ORACLE | 6 | 4 | 1 | 1 |
| CREDIT | 10 | 7 | 2 | 1 |
| FEE | 4 | 1 | 3 | 0 |
| LIQ | 5 | 2 | 3 | 0 |
| RISK | 4 | 2 | 2 | 0 |
| OPS | 2 | 1 | 1 | 0 |
| DEMO | 2 | 0 | 0 | 2 |
| WEB | 6 | 0 | 5 | 1 |
| **Funcionales** | **48** | **20** | **22** | **6** |
| NFR | 11 | 4 | 6 | 1 |
| Roadmap (planned) | 7 | — | — | — |
