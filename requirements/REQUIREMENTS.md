# Requisitos · Banco Tabula — Crédito 24/7 con fondo monetario tokenizado

> **Versión 1.1.0** · Generado por `sdd:import` el 2026-12-13 desde `specs/SPEC.md` v0.1 (05/12/2026) y `specs/diagramas/*.mmd`; ampliado por `reverse-engineer`, `reconcile` y `req-change` (CHG-2026-12-13-001).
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
- **Note:** SPEC.md no dice si `forcedTransfer` ignora la congelación o la pausa.
- **Resuelto (reverse-engineer, G-03):** ignora la pausa, la congelación y la verificación del origen; el destino debe estar verificado. Ver REQ-TOKEN-007 y `MMFShareToken.sol:67-74`.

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
> WHEN an account with `GUARDIAN_ROLE` calls `resume()` THE NAVOracle SHALL leave the suspended state **without altering the NAV timestamp** (staleness keeps being governed by REQ-ORACLE-002).
- **Source:** SPEC.md:L58, L88, L117 · **Priority:** High
- **[RECONCILED 2026-12-13] DIV-004 (B, la spec gana):** el código reiniciaba `updatedAt`. **Resuelto** por TASK-DEF-001 (commit `c6bef76`, test `test_ResumeDoesNotRefreshStaleNAV`); REQ-ORACLE-010 deprecado (CHG-2026-12-13-002, CR-014).

### REQ-ORACLE-006: Heartbeat por entorno [IMPORTED]
> THE deployment SHALL configure `heartbeat` as 24 h in the pilot and as 7 days on the demo testnet (Sepolia or Amoy), and THE web SHALL present the value that applies to each environment.
- **[CHG-2026-12-13-003]** CR-018 (MODIFY, adaptativo): «Amoy» → «demo testnet» (ADR-013).
- **Source:** SPEC.md:L46, L130 · **Priority:** Medium
- **[RECONCILED 2026-12-13] DIV-008 (B, la spec gana):** la landing muestra «24 h» como valor programado en los contratos. Defecto **TASK-DEF-003**.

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
> IF the NAV is stale or the oracle is suspended THEN THE pool SHALL reject `borrow`, and SHALL reject `withdrawCollateral` WHILE the position has obligations > 0; a withdrawal with zero obligations SHALL NOT depend on the oracle.
- **Source:** SPEC.md:L77 · **Priority:** Critical
- **[CHG-2026-12-13-001]** CR-006 (MODIFY, AUDIT CON-001): antes rechazaba toda retirada con NAV inválido. Traza: INV-003, UC-007 A1, WF-003.
```gherkin
Given el oráculo suspendido y una posición sin obligaciones
When el prestatario llama a withdrawCollateral(x)
Then la retirada tiene éxito
Given el oráculo suspendido y obligaciones > 0
When el prestatario llama a withdrawCollateral(x)
Then revierte con OracleSuspended
```

### REQ-CREDIT-007: Orden de aplicación de la devolución [IMPORTED]
> WHEN `repay` is called THE pool SHALL apply the payment first to feesOwed (transferred to `treasury`) and then to debt (returned to the pool).
- **Source:** SPEC.md:L71 · **Priority:** High

### REQ-CREDIT-008: Retirada de colateral [IMPORTED]
> WHEN a verified borrower calls `withdrawCollateral` THE pool SHALL return the requested shares, subject to REQ-CREDIT-006.
- **Source:** SPEC.md:L77 · estados-posicion.mmd · **Priority:** Critical
- **Note:** SPEC.md no indica si la retirada debe mantener el LTV ≤ 80 %.
- **Resuelto (reverse-engineer, G-01):** sí. Ver REQ-CREDIT-011 y `CollateralLendingPool.sol:236-240`.

### REQ-CREDIT-009: Liquidez del pool [IMPORTED]
> THE pool SHALL allow only accounts with `LENDER_ROLE` to supply and withdraw euro liquidity.
- **Source:** SPEC.md:L91 · **Priority:** Medium

### REQ-CREDIT-010: Operativa 24/7 [IMPORTED]
> THE pool SHALL accept collateral deposits and borrowings at any time, without business-hour restrictions.
- **Source:** SPEC.md:L8-10 · flujo-credito.mmd (`Viernes 19:00 · T2 cerrado`) · **Priority:** High

### REQ-CREDIT-020: Rescate del colateral de un prestatario sin KYC [CHG-2026-12-13-001]
> WHEN an account with `GUARDIAN_ROLE` requests the release of the collateral of a borrower who is not verified and has zero obligations THE pool SHALL transfer that collateral to a verified address designated by the agent, and SHALL reduce `position.collateral` and `totalCollateral` by the same amount; IF the borrower has obligations > 0 or the destination is not verified THEN THE pool SHALL reject the release.
- **Source:** CR-013 · AUDIT SIL-001 · decisión del usuario (Q-001: `GUARDIAN_ROLE`) · **Priority:** High · **Estado:** planned (código: CR-004)
- **Traza:** UC-016, WF-002 (Bloqueada → SinKYC), INV-007, INV-010, REQ-CREDIT-019

---

## 5. Intereses y comisiones

### REQ-FEE-001: Devengo de intereses [IMPORTED]
> WHILE a position has debt THE pool SHALL accrue interest per second as debt × (`referenceRateBps` + `spreadBps`) × Δt / year, simple within each period between interactions, and SHALL add it to the debt at every interaction (per-interaction capitalisation).
- **Source:** SPEC.md:L42-43, L67 · **Priority:** Critical
- **[RECONCILED 2026-12-13] DIV-001 (A, el código gana):** antes decía «simple interest». Ver REQ-FEE-005.

### REQ-FEE-002: Comisión de custodia [IMPORTED]
> WHILE a position has collateral THE pool SHALL accrue a custody fee of collateral value × `custodyFeeBps` × Δt / year, and SHALL add it to feesOwed.
- **Source:** SPEC.md:L45, L68 · **Priority:** High

### REQ-FEE-003: Comisión de apertura [IMPORTED]
> WHEN a credit line is increased THE pool SHALL charge an origination fee of `originationFeeBps` (0,20 %) on the increase.
- **Source:** SPEC.md:L44 · flujo-credito.mmd (paso 2) · **Priority:** High
- **[RECONCILED 2026-12-13] DIV-007 (B, la spec gana):** el contrato cumple; la landing (`page.tsx:12`) y la NatSpec (`CollateralLendingPool.sol:20`) dicen «sobre el límite». Defecto **TASK-DEF-002**.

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
> WHEN `liquidate` is executed on a position whose health factor before liquidation is ≥ h* = (1 − closeFactor) + liquidationThreshold × closeFactor × (1 + liquidationBonus) (= 0,9335 with the pilot parameters) THE position SHALL become healthy (HF ≥ 1); IF the health factor before liquidation is < h* THEN THE bank SHALL be able to liquidate again in successive calls.
- **Source:** SPEC.md:L78 · estados-posicion.mmd (`Liquidable → Endeudada`) · **Priority:** High
- **[RECONCILED 2026-12-13] DIV-002 (C, ambos):** el código no garantiza HF ≥ 1 con caídas profundas (IR-13). Se acota el requisito y se abre la petición de cambio **CR-001** (close factor del 100 % por debajo de un HF crítico), a tramitar con `/sdd:req-change`.
- **[CHG-2026-12-13-001]** CR-007 (MODIFY, AUDIT AMB-001): «moderate» se sustituye por la condición HF_pre ≥ h\* (derivación en `spec/domain.md`, INV-004).
```gherkin
Given una posición al 80 % de LTV y una caída del NAV del 8 % (HF 0,9775)
When el banco llama a liquidate(prestatario, max)
Then HF ≥ 1
Given una posición al 80 % de LTV y una caída del NAV del 20 % (HF 0,85)
When el banco llama a liquidate(prestatario, max)
Then HF < 1 y la posición sigue siendo liquidable
```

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

### REQ-RISK-006: Tarifas desde su fecha efectiva [CHG-2026-12-13-001]
> WHEN `FeeParams` change THE pool SHALL accrue every position's interest and custody up to the effective date at the previous rates, and SHALL apply the new rates only from that date.
- **Source:** CR-011 · AUDIT IMP-001 · decisión del usuario (2026-12-13) · **Priority:** High · **Estado:** planned (código: CR-003)
- **Traza:** INV-011, ADR-010, `spec/contracts.md` §4.1 (`setFeeParams`)
```gherkin
Given 2 M de deuda durante 30 días al 3,5 %
When el tipo pasa al 5,0 % y transcurren otros 30 días
Then interés = 2 M × (3,5 % × 30 + 5,0 % × 30) / 365 (± redondeo)
```

### REQ-RISK-007: Preaviso de cambios de parámetros (timelock 48 h) [CHG-2026-12-13-001]
> WHEN `RISK_ROLE` schedules a change of `RiskParams` or `FeeParams` THE system SHALL make it effective only after a timelock delay of 48 hours, during which the scheduled change is publicly visible on-chain.
- **Source:** CR-012 · AUDIT SIL-004 · decisión del usuario (Q-002: 48 h) · **Priority:** High · **Estado:** planned (código: CR-003)
- **Traza:** ADR-010, REQ-NFR-SEC-005, `spec/contracts.md` §4.1 (`setRiskParams`)
```gherkin
Given un cambio de RiskParams programado en t0
When se intenta ejecutar en t0 + 47 h
Then revierte
When se ejecuta en t0 + 48 h
Then los parámetros nuevos rigen desde ese instante
```

---

## 8. Operación y roles

### REQ-OPS-001: Pausa de emergencia del pool [IMPORTED]
> WHILE the pool is paused by an account with `GUARDIAN_ROLE` THE pool SHALL reject `depositCollateral`, `borrow` and `withdrawCollateral`, and SHALL keep accepting `repay` and `liquidate`.
- **Source:** SPEC.md:L80, L88, L120 · **Priority:** Critical
- **Note:** SPEC.md no dice si la pausa bloquea `depositCollateral`.
- **Resuelto (reverse-engineer, G-02):** sí lo bloquea; `liquidate`, `setCreditLine` y la liquidez no se bloquean. Ver REQ-OPS-003 y REQ-LIQ-008.
- **[RECONCILED 2026-12-13] DIV-003 (A, el código gana):** EARS ampliado con `depositCollateral` y `liquidate`.

### REQ-OPS-002: Separación de roles [IMPORTED]
> THE contracts SHALL enforce the seven roles of §5.3 (`AGENT`, `PUBLISHER`, `GUARDIAN`, `CREDIT`, `RISK`, `LENDER`, `LIQUIDATOR`) through OpenZeppelin AccessControl.
- **Source:** SPEC.md:L82-92, L120 · **Priority:** High
- **[RECONCILED 2026-12-13] DIV-005 (C, ambos):** para la demo se acepta la concentración de roles en el deployer (REQ-OPS-005, ADR-009). Para el piloto se añade REQ-NFR-SEC-007 y la petición de cambio **CR-002**.

---

## 9. Utilidades de la demo (solo testnet)

### REQ-DEMO-001: Grifo de EURd [IMPORTED]
> THE EuroStablecoinMock SHALL let any address claim 1 000 EURd at most once per rolling 24-hour window since that address's previous claim.
- **Source:** SPEC.md:L30, L60 · **Priority:** Medium
- **[CHG-2026-12-13-001]** CR-010 (MODIFY, AUDIT AMB-004): antes decía «per day». Alineado con REQ-DEMO-005 y `contracts.md` §5.

### REQ-DEMO-002: Alta exprés del visitante [IMPORTED]
> WHEN a visitor requests express onboarding THE DemoOnboarding contract SHALL prepare the visitor's address so it can run the credit flow, and SHALL be deployed only on the demo testnets: Polygon Amoy (80002), Ethereum Sepolia (11155111) and Anvil (31337).
- **Source:** SPEC.md:L31, L61 · **Priority:** Medium
- **[CHG-2026-12-13-003]** CR-016 (MODIFY, adaptativo): se añade Sepolia a las redes permitidas (ADR-013).
- **Note:** SPEC.md no detalla qué concede el alta (identidad, línea, BTMF).
- **Resuelto (reverse-engineer, G-05):** ver REQ-DEMO-003 y `DemoOnboarding.sol:22-72`.
- **[RECONCILED 2026-12-13] DIV-011 (B, la spec gana):** ni `Deploy.s.sol` ni el contrato comprueban `block.chainid`. Defecto **TASK-DEF-004** (prioridad High).

---

## 10. Web (`web/`)

### REQ-WEB-001: Páginas [IMPORTED]
> THE web SHALL provide `/` (value proposition and parameters), `/demo` («Demo automática» button, manual steps and an on-chain tab) and `/arquitectura` (diagrams).
- **Source:** SPEC.md:L99 · **Priority:** High

### REQ-WEB-002: Simulación sin red [IMPORTED]
> THE web SHALL simulate the credit flow in the browser (`src/lib/simulator.ts`), without needing a network, using the contract's accrual, LTV, health-factor and liquidation formulas with simplified guards and amounts scaled ×1 000 relative to the on-chain demo.
- **Source:** SPEC.md:L100 · arquitectura.mmd · **Priority:** High
- **[RECONCILED 2026-12-13] DIV-009 (A, el código gana):** se documentan las simplificaciones SD-01…07. Recomendado el test de paridad TG-14.

### REQ-WEB-003: Modo on-chain [IMPORTED]
> WHEN a wallet is connected on a supported network THE web SHALL let the user perform express onboarding, deposit, borrow, EURd faucet, repay all and withdraw.
- **Source:** SPEC.md:L101 · **Priority:** High

### REQ-WEB-004: Refresco de la posición [IMPORTED]
> WHILE the on-chain tab is open THE web SHALL read `positionOf`, balances and NAV every 8 s.
- **Source:** SPEC.md:L101 · **Priority:** Medium

### REQ-WEB-005: Billeteras y redes [IMPORTED]
> THE web SHALL connect wallets through RainbowKit, SHALL support Ethereum Sepolia (11155111), Polygon Amoy (80002) and Anvil (31337), and SHALL operate on-chain on the network recorded in `deployed-addresses.json`, using working public RPC endpoints by default.
- **Source:** SPEC.md:L98, L102 · **Priority:** High
- **[CHG-2026-12-13-003]** CR-017 (MODIFY, adaptativo): + Sepolia; RPC por defecto de Amoy sustituido (el anterior ya no resuelve) (ADR-013).

### REQ-WEB-006: Publicación [IMPORTED]
> THE web SHALL be publicly deployed on Vercel (root directory `web`) for the presentation on 15/12/2026.
- **Source:** SPEC.md:L11-12, L129 · **Priority:** High
- **[RECONCILED 2026-12-13] DIV-013 (D, diferido):** implementación parcial; el despliegue en Amoy y Vercel queda pendiente tras el recorrido SDD.

---

## 11. Requisitos no funcionales

Los escenarios de calidad y los criterios de verificación están en `spec/nfr.md`.

| ID | Requisito (EARS) | Origen | Prioridad | Estado |
|---|---|---|---|---|
| REQ-NFR-SEC-001 | THE contracts SHALL build on OpenZeppelin 5 and protect every pool function that transfers tokens with ReentrancyGuard. *(RECONCILED DIV-010)* | SPEC.md:L116 | Critical | active |
| REQ-NFR-SEC-002 | THE contract test suite SHALL cover the invariants INV-001…006, including a fuzz test of ≥ 256 runs for INV-002; compliance is measured per invariant, not by test count. *(CR-015)* | SPEC.md:L73-80, L116 | Critical | **partial** *(CR-009: INV-003 con obligaciones, INV-004(b/c) e INV-006 pendientes de TG-02, TG-05 y TG-01)* |
| REQ-NFR-SEC-003 | THE contracts SHALL undergo an external security audit before the pilot. | SPEC.md:L116 | High | planned |
| REQ-NFR-SEC-004 | THE production role keys SHALL be held in MPC/HSM custody. | SPEC.md:L94 · arquitectura.mmd | High | planned |
| REQ-NFR-SEC-005 | THE production parameter changes SHALL pass through a timelock. | SPEC.md:L94 | High | planned |
| REQ-NFR-CMP-001 | THE system SHALL prevent unverified addresses from holding BTMF or using the pool (anti-financial-crime). | SPEC.md:L118 | Critical | active |
| REQ-NFR-CMP-002 | THE system SHALL provide an emergency pause on the pool (by the 24/7 `GUARDIAN_ROLE`, DORA) and on the token (by the transfer agent, `AGENT_ROLE`), with segregated roles. *(RECONCILED DIV-006)* | SPEC.md:L88, L120 | Critical | active |
| REQ-NFR-SEC-007 | WHEN deploying the pilot THE deployment SHALL assign each role of §5.3 to its own custodial (MPC/HSM) account and SHALL make the deployer renounce every role. *(RECONCILED DIV-005 → CR-002)* | SPEC.md:L82-94 | High | planned |
| REQ-NFR-CMP-003 | THE system SHALL operate on a public network with restricted access controlled by the bank (no consortium). | SPEC.md:L19 | High | active |
| REQ-NFR-LIQ-001 | THE bank SHALL act as liquidator of last resort, with LTV 80/85 and close factor 50 % absorbing weekend NAV moves. | SPEC.md:L119 | High | active |
| REQ-NFR-AVL-001 | THE credit flow SHALL be available 24/7 and complete within minutes. | SPEC.md:L8-10 | High | active |
| REQ-NFR-DEP-001 | THE deployment SHALL be reproducible following §9 (env, tests, deploy script, ABI export, Vercel, NAV refresh) on the demo testnet selected in ADR-013. *(CR-019)* | SPEC.md:L123-130 | Medium | active |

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

## 13. Requisitos derivados del código (reverse-engineer, 2026-12-13)

> Marcas originales: `[INFERRED]` = comportamiento observable en el código que SPEC.md no menciona; `[IMPLICIT-RULE]` = regla de negocio codificada en un condicional sin documentar.
> **`/sdd:reconcile` (2026-12-13): todos aceptados como `RECONCILED`**, salvo REQ-ORACLE-010, que se clasificó como **DEFECT** (la spec gana: ver DIV-004) y quedó **deprecado** tras corregirse el código (CR-014, §15). Ver `reconciliation/RECONCILIATION-REPORT.md`.
> ⚠ indica que el comportamiento está identificado como riesgo en `findings/FINDINGS-REPORT.md`: se documenta **lo que hace el código**, no lo que debería hacer.

### Identidad
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-KYC-004 | IF `expiresAt ≤ now` or `account = 0x0` THEN `registerIdentity` SHALL revert (`InvalidExpiry` / `ZeroAddress`). | RECONCILED (INFERRED) | `IdentityRegistry.sol:30-31` | Medium |
| REQ-KYC-005 | THE deployment SHALL register the pool, the admin and the treasury as infrastructure identities (investorType 9) without expiry (`expiresAt = 2^64 − 1`). *(CHG-2026-12-13-001 CR-008, AUDIT SIL-002; antes: 365 días)* ⚠ El código actual usa 365 días → CR-005 | CHANGED (antes RECONCILED) | `Deploy.s.sol:74-77` | High |
| REQ-KYC-006 | THE IdentityRegistry SHALL store country and investorType without any contract enforcing rules on them. | RECONCILED (IMPLICIT-RULE) | `IdentityRegistry.sol:32` | Low |

### Token
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-TOKEN-007 | WHEN an ordinary transfer occurs THE token SHALL require both parties not frozen and both verified; WHEN `forcedTransfer` is used THE token SHALL only require the receiver to be verified (bypassing pause and freeze). | RECONCILED (IMPLICIT-RULE) | `MMFShareToken.sol:67-74,95-105` | High |
| REQ-TOKEN-008 | WHILE the token is paused `mint` and `burn` SHALL still succeed; `burn` SHALL succeed regardless of freeze or verification of the holder. | RECONCILED (IMPLICIT-RULE) | `MMFShareToken.sol:95-98` | Low |
| REQ-TOKEN-009 | THE token SHALL let `DEFAULT_ADMIN_ROLE` replace the IdentityRegistry (`setIdentityRegistry`, non-zero). | RECONCILED (INFERRED) | `MMFShareToken.sol:45-49` | Low |

### Oráculo
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-ORACLE-007 | WHEN an account with `GUARDIAN_ROLE` calls `suspend()` THE NAVOracle SHALL enter the suspended state (no event emitted). | RECONCILED (INFERRED) | `NAVOracle.sol:70-72` | Medium |
| REQ-ORACLE-008 | THE NAVOracle SHALL let `DEFAULT_ADMIN_ROLE` change `heartbeat` (> 0) and `maxDeviationBps` (1…10 000). | RECONCILED (INFERRED) | `NAVOracle.sol:74-79` | Medium |
| REQ-ORACLE-009 | WHEN the circuit breaker trips THE NAVOracle SHALL still store the jumped NAV as the current value. | RECONCILED (IMPLICIT-RULE) | `NAVOracle.sol:53-59` | Medium |
| ~~REQ-ORACLE-010~~ | **Deprecated (2026-12-13)**: ver §15. | DEPRECATED (CR-014) | — | — |
| REQ-ORACLE-011 | THE NAVOracle SHALL expose `latestNAV()` returning (nav, updatedAt, suspended) without validation, for dashboards. | RECONCILED (INFERRED) | `NAVOracle.sol:89-91` | Low |
| REQ-ORACLE-012 | IF `newNav = 0` (or `initialNav = 0`) THEN THE NAVOracle SHALL revert (`ZeroNAV`). | RECONCILED (INFERRED) | `NAVOracle.sol:35,49` | Medium |

### Crédito
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-CREDIT-011 | WHEN `withdrawCollateral` leaves obligations > 0 THE pool SHALL reject it IF obligations > remaining collateral × NAV × `ltvBps`. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:236-240` | Critical |
| REQ-CREDIT-012 | IF `amount` exceeds the pool's EUR balance THEN `borrow` SHALL revert (`InsufficientLiquidity`). | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:215-216` | High |
| REQ-CREDIT-013 | THE pool SHALL allow any account to `repay` on behalf of a borrower, and SHALL interpret `type(uint256).max` as "everything owed". | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:223-228,370-371` | Medium |
| REQ-CREDIT-014 | IF an amount of 0 is passed to deposit, borrow, repay, withdraw, supply or liquidate THEN THE pool SHALL revert (`ZeroAmount`). | RECONCILED (INFERRED) | `CollateralLendingPool.sol:158,197,208,225,231,266` | Low |
| REQ-CREDIT-015 | THE pool SHALL let `DEFAULT_ADMIN_ROLE` change `treasury` (non-zero). | RECONCILED (INFERRED) | `CollateralLendingPool.sol:151-155` | Medium |
| REQ-CREDIT-016 | THE pool SHALL expose `positionOf(user)` including pending accrual, `maxBorrow`, health factor and `availableToBorrow = min(LTV headroom, line headroom, pool liquidity)`, valued at `latestNAV`. | RECONCILED (INFERRED) | `CollateralLendingPool.sol:294-312` | High |
| REQ-CREDIT-017 | THE pool SHALL expose `utilizationBps = totalDebt / (totalDebt + cash)` and the cumulative totals of interest, origination and custody fees. | RECONCILED (INFERRED) | `CollateralLendingPool.sol:73-77,332-336` | Low |
| REQ-CREDIT-018 | WHEN `setCreditLine` lowers the limit (even below current debt) THE pool SHALL accept it without charging a fee; a later increase SHALL be charged again on the increase. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:176-181` | Low |
| REQ-CREDIT-019 | WHILE a borrower is not verified (expired or removed) THE pool SHALL reject deposit, borrow and withdraw, and SHALL keep accepting repay and liquidation; the collateral stays locked. ⚠ IR-02 | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:107-110` · `MMFShareToken.sol:96` | High |

### Comisiones
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-FEE-005 | WHEN any operation touches a position THE pool SHALL accrue pending interest into `debt` (so later interest is computed on it: per-interaction capitalisation). | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:340-353` | Medium |
| REQ-FEE-006 | THE pool SHALL value collateral for custody accrual with `latestNAV()` (unvalidated), even while the oracle is stale or suspended. ⚠ IR-05 | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:343,363` | Medium |
| REQ-FEE-007 | THE origination fee SHALL count towards obligations immediately, so a position with a line and no collateral has HF = 0. ⚠ IR-01 | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:178,389-393` | Medium |

### Liquidación
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-LIQ-006 | IF the NAV is stale or the oracle suspended THEN `liquidate` SHALL revert. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:259` | High |
| REQ-LIQ-007 | WHEN a liquidation exhausts the collateral while obligations remain THE pool SHALL emit `BadDebt` and SHALL keep the remaining debt on the position. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:270,276` | Medium |
| REQ-LIQ-008 | WHILE the pool is paused `liquidate` SHALL remain available. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:251-255` | High |
| REQ-LIQ-009 | THE seized collateral SHALL be capped at the position's collateral, and the bonus SHALL apply to the whole amount paid (fees + debt). | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:268-270` | Medium |

### Riesgo y operación
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-RISK-005 | IF `ltvBps = 0` or `liquidationBonusBps > 1 000` or `closeFactorBps ∉ [1 000, 10 000]` THEN THE pool SHALL reject `RiskParams`. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:398-399` | Medium |
| REQ-OPS-003 | WHILE the pool is paused `depositCollateral` SHALL revert. | RECONCILED (IMPLICIT-RULE) | `CollateralLendingPool.sol:196` | High |
| REQ-OPS-004 | THE token SHALL be paused and unpaused by `AGENT_ROLE` (the token has no `GUARDIAN_ROLE`). | RECONCILED (IMPLICIT-RULE) | `MMFShareToken.sol:76-82` | Medium |
| REQ-OPS-005 | THE deployment SHALL grant every role of every contract to the single deployer key. ⚠ IR-20 | RECONCILED (IMPLICIT-RULE) | constructores · `Deploy.s.sol:46-56` | High |

### Demo
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-DEMO-003 | WHEN a not-yet-onboarded visitor calls `onboard()` while enabled THE DemoOnboarding SHALL register a 30-day KYC (ES, professional), mint 10 000 BTMF and 500 EURd, and set a 5 000 EURd credit line; a second call SHALL revert. | RECONCILED (INFERRED) | `DemoOnboarding.sol:22-27,59-72` | Medium |
| REQ-DEMO-004 | THE DemoOnboarding admin SHALL be able to disable or enable onboarding. | RECONCILED (INFERRED) | `DemoOnboarding.sol:74-77` | Low |
| REQ-DEMO-005 | THE faucet SHALL mint 1 000 EURd per call and SHALL reject calls within 24 h of the caller's previous call (`FaucetCooldown`). | RECONCILED (INFERRED) | `EuroStablecoinMock.sol:13-14,29-34` | Low |

### Web
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-WEB-007 | THE web SHALL offer a stress comparison of the same loan against bitcoin collateral (orientative Aave-like parameters) and MMF collateral (pilot parameters, sensitivity 1/50), with drop presets. | RECONCILED (INFERRED) | `components/demo/StressCompare.tsx` | Medium |
| REQ-WEB-008 | THE web SHALL record the last 30 transactions per browser (localStorage) with links to the block explorer, and notify each transaction with a toast. | RECONCILED (INFERRED) | `hooks/useTx.ts`, `TxHistory.tsx` | Low |
| REQ-WEB-009 | WHEN the allowance is insufficient THE web SHALL request `approve(max)` before `depositCollateral` or `repay`. | RECONCILED (INFERRED) | `OnchainDemo.tsx:86-101` | Medium |
| REQ-WEB-010 | IF contracts are not deployed (zero address) THEN the on-chain tab SHALL show deployment instructions; IF the wallet is on another network THEN it SHALL offer to switch. | RECONCILED (INFERRED) | `OnchainDemo.tsx:45-78`, `config/contracts.ts:17` | Medium |
| REQ-WEB-011 | THE automatic demo SHALL run the 8 guided steps every 2,5 s, and an optional liquidation scenario SHALL be available outside the main path. | RECONCILED (INFERRED) | `SimulatedDemo.tsx:17-34,63-75` | Medium |

### No funcionales
| ID | Requisito (EARS) | Marca | Ref. código | Prio. |
|---|---|---|---|---|
| REQ-NFR-OBS-001 | THE contracts SHALL emit an event for every state change (except `NAVOracle.suspend` and `DemoOnboarding.setEnabled`). | RECONCILED (INFERRED) | todos | Medium |
| REQ-NFR-SEC-006 | THE contracts SHALL use custom errors with parameters, and SafeERC20 for every token movement in the pool. | RECONCILED (INFERRED) | `CollateralLendingPool.sol:25,97-105` | Low |

---

## 14. Trazabilidad de los requisitos importados al código

| REQ | Código |
|---|---|
| REQ-KYC-001…003 | `IdentityRegistry.sol:26-46` |
| REQ-TOKEN-001…006 | `MMFShareToken.sol:52-105` |
| REQ-ORACLE-001…005 | `NAVOracle.sol:48-86` |
| REQ-ORACLE-006 | `Deploy.s.sol:49`, `anvil-local.sh` (`NAV_HEARTBEAT=604800`) |
| REQ-CREDIT-001 | `CollateralLendingPool.sol:171-184` |
| REQ-CREDIT-002 | `CollateralLendingPool.sol:196-205` |
| REQ-CREDIT-003 | `CollateralLendingPool.sol:385-387` |
| REQ-CREDIT-004/005 | `CollateralLendingPool.sol:207-221` |
| REQ-CREDIT-006 | `NAVOracle.sol:82-86` (vía `getNAV` en `:213,238`) |
| REQ-CREDIT-007 | `CollateralLendingPool.sol:368-383` |
| REQ-CREDIT-008 | `CollateralLendingPool.sol:230-245` |
| REQ-CREDIT-009 | `CollateralLendingPool.sol:157-168` |
| REQ-CREDIT-010 | no hay restricción horaria en el código (cumple por ausencia) |
| REQ-FEE-001/002 | `CollateralLendingPool.sol:340-365` |
| REQ-FEE-003 | `CollateralLendingPool.sol:176-180` |
| REQ-FEE-004 | `CollateralLendingPool.sol:372-380` |
| REQ-LIQ-001 | `CollateralLendingPool.sol:389-394` |
| REQ-LIQ-002…004 | `CollateralLendingPool.sol:251-277` |
| REQ-LIQ-005 | **no lo garantiza el código** (IR-13): solo lo cumple el escenario de test |
| REQ-RISK-001…003 | `CollateralLendingPool.sol:143-149,396-413` |
| REQ-RISK-004 | `Deploy.s.sol:39-40,64-69` |
| REQ-OPS-001 | `CollateralLendingPool.sol:186-192` + `whenNotPaused` |
| REQ-OPS-002 | roles declarados en los 4 contratos (separados en código, **no en el despliegue**: REQ-OPS-005) |
| REQ-DEMO-001 | `EuroStablecoinMock.sol:29-34` |
| REQ-DEMO-002 | `DemoOnboarding.sol` |
| REQ-WEB-001 | `app/page.tsx`, `app/demo/page.tsx`, `app/arquitectura/page.tsx` |
| REQ-WEB-002 | `lib/simulator.ts`, `SimulatedDemo.tsx` (con deriva SD-01…07) |
| REQ-WEB-003/004 | `OnchainDemo.tsx:28-43,86-144` |
| REQ-WEB-005 | `lib/wagmi.ts` |
| REQ-WEB-006 | `vercel.json` (pendiente de desplegar) |
| REQ-RISK-006, REQ-RISK-007 | **sin código**: planned, CR-003 |
| REQ-CREDIT-020 | **sin código**: planned, CR-004 |

---

## 15. Requisitos deprecados

| ID | Enunciado anterior | Status | Motivo | Migración |
|---|---|---|---|---|
| REQ-ORACLE-010 | WHEN `resume()` is called THE NAVOracle SHALL reset `updatedAt` to now, so a previously stale NAV becomes valid again. | **Deprecated (2026-12-13)**, CR-014 | Describía un defecto (DIV-004, IR-06) que se corrigió con TASK-DEF-001 (`c6bef76`); el comportamiento vigente es REQ-ORACLE-005 | Ninguna: `PublishNAV.s.sol` publica antes de reanudar. El ID no se reutiliza |

---

## Resumen

> Versión **1.1.0** (2026-12-13, CHG-2026-12-13-001). Los 3 requisitos añadidos están en estado *planned* (pendientes de código: CR-003, CR-004).

| Grupo | Importados | Inferidos | Añadidos (CHG) | Total | Critical | High | Medium | Low |
|---|---|---|---|---|---|---|---|---|
| KYC | 3 | 3 | 0 | 6 | 2 | 2 | 1 | 1 |
| TOKEN | 6 | 3 | 0 | 9 | 1 | 5 | 1 | 2 |
| ORACLE | 6 | 5 | 0 | 11 | 4 | 1 | 5 | 1 |
| CREDIT | 10 | 9 | 1 | 20 | 8 | 6 | 3 | 3 |
| FEE | 4 | 3 | 0 | 7 | 1 | 3 | 3 | 0 |
| LIQ | 5 | 4 | 0 | 9 | 2 | 5 | 2 | 0 |
| RISK | 4 | 1 | 2 | 7 | 2 | 4 | 1 | 0 |
| OPS | 2 | 3 | 0 | 5 | 1 | 3 | 1 | 0 |
| DEMO | 2 | 3 | 0 | 5 | 0 | 0 | 3 | 2 |
| WEB | 6 | 5 | 0 | 11 | 0 | 5 | 5 | 1 |
| **Funcionales** | **48** | **39** | **3** | **90** | **21** | **34** | **25** | **10** |
| NFR | 11 | 3 | 0 | 14 | 4 | 7 | 2 | 1 |
| Roadmap (planned) | 7 | 0 | 0 | 7 | — | — | — | — |
| Deprecados (§15) | — | 1 | — | 1 | — | — | — | — |
