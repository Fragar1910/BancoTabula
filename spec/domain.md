# Modelo de dominio · Banco Tabula

> Generado por `sdd:import` el 2026-12-13 desde `specs/SPEC.md` v0.1 y `specs/diagramas/*.mmd`. [IMPORTED]
> Completado por `reverse-engineer` (2026-12-13) con los campos del código (marcados `[INFERRED]`). Las firmas, eventos y errores están en `spec/contracts.md`.

## 0. Glosario *(AUDIT INC-001)*

| Término canónico | Definición | Símbolo en el código | No usar |
|---|---|---|---|
| Prestatario | Tesorería de una empresa cliente que aporta colateral y dispone de crédito | `borrower`, `msg.sender` en el pool | «tesorería» sin calificar, «cliente» en specs técnicas |
| Tesorería del banco | Unidad de Banco Tabula que aporta liquidez y ejecuta liquidaciones | `LENDER_ROLE`, `LIQUIDATOR_ROLE` | «tesorería» sin calificar |
| Cuenta de comisiones | Dirección que recibe las comisiones de apertura y custodia | `treasury` | «tesorería» |
| Participación (BTMF) | Unidad del token del fondo monetario; EUTBL en el piloto | `MMFShareToken` (alias «tMMF» en la NatSpec) | «share» en specs en español |
| Colateral | Participaciones depositadas en el pool como prenda | `position.collateral` | — («prenda» solo en sentido jurídico) |
| Valor del colateral | Colateral × NAV | `collateralValue` | — |
| Deuda | Principal más interés capitalizado | `position.debt` | «préstamo» para el saldo |
| Comisiones pendientes | Apertura y custodia no pagadas | `position.feesOwed` | «fees» |
| Obligaciones | Deuda + comisiones pendientes | `debt + feesOwed` | «deuda total» |
| Línea de crédito | Límite máximo de deuda concedido | `position.creditLimit` | «límite» sin calificar |
| LTV | Obligaciones / valor del colateral; máximo para disponer: `ltvBps` | `ltvBps` | — |
| Umbral de liquidación | Fracción del valor que cubre las obligaciones antes de ser liquidable | `liquidationThresholdBps` | — |
| Factor de salud (HF) | Valor × umbral / obligaciones; liquidable si < 1 | `healthFactor` (1e18 = 1,0) | — |
| Close factor | Fracción máxima de las obligaciones pagada por liquidación | `closeFactorBps` | — |
| Bonus de liquidación | Prima en colateral para el liquidador | `liquidationBonusBps` | — |
| NAV válido | NAV no caducado y oráculo no suspendido | `getNAV()` sin revertir | — |
| Heartbeat | Antigüedad máxima del NAV | `heartbeat` | — |
| Cortacircuitos | Suspensión automática por salto > `maxDeviationBps` | `suspended`, `CircuitBreakerTripped` | — |
| Guardián | Guardia 24/7 de Riesgos (DORA) | `GUARDIAN_ROLE` | — |
| Agente | Agente KYC y de transferencias (ERC-3643) | `AGENT_ROLE` | — |
| EURd / EURe | Stablecoin euro de prueba (testnet de la demo) / real (mainnet) | `loanToken` | — |

## 1. Entidades

### ENT-001 Identity (`IdentityRegistry`)
| Campo | Tipo | Descripción | Origen |
|---|---|---|---|
| account | address | Dirección de la empresa o el visitante | SPEC.md:L56 |
| verified | bool | Alta activa `[INFERRED]` | `IIdentityRegistry.sol:10` |
| country | código de país | País del cliente (KYC/KYB) | SPEC.md:L56 |
| investorType | enum | Tipo de inversor (profesional, etc.) | SPEC.md:L56 |
| expiry | timestamp | Caducidad del KYC | SPEC.md:L56 |

Regla derivada: `isVerified(a)` es verdadero si la identidad está registrada y `now < expiry` (REQ-KYC-002).

**Identidades de infraestructura** (investorType 9: pool, administrador y cuenta `treasury`): se registran **sin caducidad**, con `expiresAt = 2^64 − 1` (REQ-KYC-005). Así su verificación no puede bloquear las aportaciones, retiradas ni liquidaciones de los prestatarios. ⚠ `Deploy.s.sol` las registra con 365 días → **CR-005**. *(AUDIT SIL-002)*

### ENT-002 FundShare (`MMFShareToken`, BTMF; alias «tMMF» en la NatSpec, REF-01)
ERC-20 restringido al estilo ERC-3643, que representa participaciones del fondo EUTBL (REQ-RM-005).
Estado adicional: `frozen[address]` y `paused`. Operaciones del agente: `mint`, `burn`, `freeze`, `forcedTransfer`, `pause`. Consulta: `canTransfer`.
Origen: SPEC.md:L57.

### ENT-003 NAV (`NAVOracle`)
| Campo | Tipo | Descripción | Origen |
|---|---|---|---|
| nav | uint, 18 decimales | Valor liquidativo por participación, en EUR | SPEC.md:L58 |
| updatedAt | timestamp | Momento de la última publicación | SPEC.md:L46 (implícito) |
| heartbeat | segundos | Caducidad: 24 h en el piloto, 7 días en la testnet de la demo | SPEC.md:L46 · ADR-013 |
| maxDeviationBps | bps | Salto máximo admitido: 50 bps | SPEC.md:L47 |
| suspended | bool | Cortacircuitos activado | SPEC.md:L58 |

### ENT-004 CreditLine
Límite de crédito por prestatario, que fija `CREDIT_ROLE`. Su aumento devenga la comisión de apertura (REQ-FEE-003). Origen: SPEC.md:L44, L59.

### ENT-005 Position (`CollateralLendingPool.positionOf`)
| Campo | Tipo | Descripción | Origen |
|---|---|---|---|
| creditLimit | EUR | Línea concedida (ENT-004) | SPEC.md:L66 |
| collateral | participaciones BTMF | Colateral en custodia del pool | SPEC.md:L65 |
| debt | EUR | Principal más interés devengado | SPEC.md:L67 |
| feesOwed | EUR | Comisiones de apertura y custodia pendientes | SPEC.md:L68 |
| lastAccrual | uint64 | Marca del último devengo `[INFERRED]` | `CollateralLendingPool.sol:64` |

Derivados: `collateralValue = collateral × nav`, `maxBorrow = collateralValue × ltvBps`, `obligations = debt + feesOwed`, `healthFactor = collateralValue × liquidationThresholdBps / obligations`. Estados canónicos *(AUDIT SEM-002)*: es la única lista válida; WF-002 y los diagramas deben usar estos nombres.

| Estado | Condición formal |
|---|---|
| SinKYC | `!isVerified` ∧ `collateral = 0` ∧ obligaciones = 0 |
| Bloqueada | `!isVerified` ∧ (`collateral > 0` ∨ obligaciones > 0) |
| Verificada | `isVerified` ∧ `creditLimit = 0` ∧ `collateral = 0` ∧ obligaciones = 0 |
| ConLinea | `isVerified` ∧ `creditLimit > 0` ∧ `collateral = 0` ∧ `debt = 0` (puede haber `feesOwed` de apertura: HF = 0, REQ-FEE-007) |
| Colateralizada | `isVerified` ∧ `collateral > 0` ∧ `debt = 0` ∧ HF ≥ 1 |
| Endeudada | `isVerified` ∧ `debt > 0` ∧ HF ≥ 1 |
| Liquidable | `collateral > 0` ∧ HF < 1 (independiente del KYC: puede coexistir con Bloqueada) |
| Incobrable | `collateral = 0` ∧ `debt > 0` (tras una liquidación que agota el colateral) |

«EnRiesgo» **no** es un estado: es un indicador de la UI (LTV usado > 80 % con HF ≥ 1).

### ENT-006 RiskParams
| Campo | Piloto | Límite | Origen |
|---|---|---|---|
| ltvBps | 8 000 | > 0 y < liquidationThresholdBps | SPEC.md:L38, L49 |
| liquidationThresholdBps | 8 500 | < 10 000; × (1 + bonus) < 10 000 | SPEC.md:L39, L49 |
| liquidationBonusBps | 200 | ≤ 1 000 `[IMPLICIT-RULE]` | SPEC.md:L40 · `CollateralLendingPool.sol:399` |
| closeFactorBps | 5 000 | 1 000…10 000 `[IMPLICIT-RULE]` | SPEC.md:L41 · `CollateralLendingPool.sol:399` |

### ENT-007 FeeParams
| Campo | Piloto | Límite | Origen |
|---|---|---|---|
| referenceRateBps (coste de fondos) | 200 | ≤ 2 000 | SPEC.md:L42, L49 |
| spreadBps (margen) | 150 | ≤ 1 000 | SPEC.md:L43, L50 |
| originationFeeBps | 20 | ≤ 200 | SPEC.md:L44, L50 |
| custodyFeeBps | 5 | ≤ 100 | SPEC.md:L45, L50 |

### ENT-008 Pool
Liquidez en EUR (EURd en Amoy, EURe en mainnet) que aporta `LENDER_ROLE`, la dirección `treasury` que recibe las comisiones y el estado `paused`. Origen: SPEC.md:L59, L71, L91.
`[INFERRED]` Totales: `totalCollateral`, `totalDebt` (incluye intereses), `totalInterestAccrued`, `totalOriginationFees` y `totalCustodyFees` (`CollateralLendingPool.sol:73-77`). Caja = `loanToken.balanceOf(pool)`.

### ENT-009 DemoFaucet / DemoOnboarding `[INFERRED]`
`EuroStablecoinMock.lastFaucet[address]` (cooldown de 24 h, 1 000 EURd); `DemoOnboarding.onboarded[address]`, `enabled` y `admin`. Solo testnet.

## 2. Fórmulas (SPEC.md:L63-71)

| ID | Fórmula |
|---|---|
| F-01 | `collateralValue = shares × NAV` |
| F-02 | Disposición válida ⇔ `debt + feesOwed ≤ collateralValue × 80 %` ∧ `debt ≤ creditLimit` |
| F-03 | `interest = debt × (2,0 % + 1,5 %) × Δt / year` → se suma a `debt` |
| F-04 | `custody = collateralValue × 0,05 % × Δt / year` → se suma a `feesOwed` |
| F-05 | `HF = collateralValue × 85 % / (debt + feesOwed)`; liquidable ⇔ HF < 1 |
| F-06 | Liquidación: `paid ≤ 50 % × obligations`; `seizedShares = paid × 1,02 / NAV` |
| F-07 | Devolución: primero `feesOwed` → treasury, después `debt` → pool |

## 3. Invariantes (SPEC.md:L73-80)

| ID | Invariante | Requisitos | Origen |
|---|---|---|---|
| INV-001 | Nadie sin KYC vigente puede recibir BTMF, abrir línea, aportar ni disponer. | REQ-KYC-002, REQ-TOKEN-001, REQ-CREDIT-001, REQ-CREDIT-002 | L75 |
| INV-002 | Tras cualquier `borrow` o `withdrawCollateral` iniciado por el prestatario, obligaciones ≤ valor del colateral × `ltvBps` (fuzz de `borrow`, 256 ejecuciones). El devengo y las caídas del NAV pueden superar ese límite sin acción del prestatario, hasta el umbral de liquidación (INV-004). *(AUDIT INV-W03)* | REQ-CREDIT-004, REQ-CREDIT-011 | L76 |
| INV-003 | No se presta, ni se retira colateral **mientras la posición tenga obligaciones**, con el NAV caducado o el oráculo suspendido. Sin obligaciones, la retirada no depende del oráculo. *(AUDIT CON-001)* | REQ-CREDIT-006, REQ-ORACLE-002, REQ-ORACLE-004 | L77 |
| INV-004 | (a) Una posición con HF ≥ 1 no se puede liquidar. (b) Si se liquida una posición con **HF_pre ≥ h\* = (1 − closeFactor) + liquidationThreshold · closeFactor · (1 + liquidationBonus)** (= 0,9335 con los parámetros del piloto, lo que equivale a una caída del NAV ≤ 12,1 % desde LTV 80 %), entonces HF_post ≥ 1. (c) Si HF_pre < h\*, una sola liquidación no restaura la salud: se requieren liquidaciones sucesivas y puede quedar deuda incobrable. *(RECONCILED DIV-002 · AUDIT AMB-001 · CR-001)* | REQ-LIQ-002, REQ-LIQ-005, REQ-LIQ-007 | L78 |
| INV-005 | **Precondiciones:** un único periodo de devengo de 365 días sin interacciones intermedias, NAV constante = 1,00 y parámetros de REQ-RISK-004. Con ellas, el ejemplo del Word (colateral 10 M€, línea 5 M€, disposición de 2 M€) produce exactamente 45 000 € para el banco (margen 30 000 + apertura 10 000 + custodia 5 000). Con interacciones intermedias el interés se capitaliza (REQ-FEE-005) y el importe es mayor. *(AUDIT INV-W01)* | REQ-FEE-001…004 | L79 |
| INV-006 | La pausa del pool bloquea aportaciones, préstamos y retiradas de colateral, pero no devoluciones ni liquidaciones. *(RECONCILED DIV-003)* | REQ-OPS-001, REQ-OPS-003, REQ-LIQ-008 | L80 |

### Derivación de h\* (INV-004)

Sean V el valor del colateral, D las obligaciones, t el umbral, c el close factor y b el bonus. Liquidar paga c·D y retira c·D·(1+b) de valor:
HF_post = t·(V − c·D·(1+b)) / ((1−c)·D) ≥ 1 ⇔ t·V/D ≥ (1−c) + t·c·(1+b) ⇔ HF_pre ≥ h\*.
Con t = 0,85, c = 0,5 y b = 0,02: h\* = 0,5 + 0,4335 = **0,9335**. Una posición al 80 % de LTV tiene HF = 1,0625, así que h\* se alcanza con una caída del NAV del 1 − 0,9335/1,0625 = **12,1 %**; es liquidable a partir del 5,9 %.
Comprobación: `test_LiquidationAfterNAVDrop` (−8 %): HF_pre = 0,9775 ≥ h\* → HF_post ≈ 1,088. Supuestos: el colateral no se agota (se cumple si HF_pre ≥ t·c·(1+b) = 0,4335) y se ignora el redondeo.

## 4. Roles (SPEC.md:L82-94)

| Rol | Contratos | Titular en Banco Tabula |
|---|---|---|
| `AGENT_ROLE` | IdentityRegistry, MMFShareToken | Onboarding KYC / agente de transferencias |
| `PUBLISHER_ROLE` | NAVOracle | Spiko o el administrador del fondo |
| `GUARDIAN_ROLE` | NAVOracle, Pool | Riesgos, guardia 24/7 (DORA) |
| `CREDIT_ROLE` | Pool | Admisión de riesgos |
| `RISK_ROLE` | Pool | Comité de riesgos |
| `LENDER_ROLE` | Pool | Tesorería del banco (liquidez) |
| `LIQUIDATOR_ROLE` | Pool | Tesorería del banco (ejecución de la prenda) |

En producción las claves viven en custodia MPC/HSM (REQ-NFR-SEC-004) y los cambios de parámetros pasan por un timelock (REQ-NFR-SEC-005).

## 5. Invariantes inferidos del código `[INFERRED]`

| ID | Invariante | Ref. |
|---|---|---|
| INV-007 | `totalCollateral = Σ posiciones.collateral` (se actualiza en deposit, withdraw y liquidate). | `CollateralLendingPool.sol:201,242,272` |
| INV-008 | `seized ≤ position.collateral` en toda liquidación. | `CollateralLendingPool.sol:270` |
| INV-009 | `repay` nunca cobra más que `feesOwed + debt`. | `CollateralLendingPool.sol:370-371` |
| INV-010 | Ninguna dirección no verificada recibe BTMF, salvo `address(0)` (burn). | `MMFShareToken.sol:96` |
| INV-011 | El devengo de cada intervalo de tiempo usa los `FeeParams` vigentes **en ese intervalo**: un cambio de tarifas no se aplica a tiempo anterior a su fecha efectiva. *(AUDIT IMP-001 · ADR-010 · REQ-RISK-006)* ⚠ La implementación actual no lo cumple → CR-003 | especificado (no implementado) |
| INV-012 | `totalDebt = Σ position.debt` sobre todas las posiciones, incluida la deuda Incobrable; `utilizationBps` depende de ello. *(AUDIT INV-W02)* | `CollateralLendingPool.sol:218,349,378` |
