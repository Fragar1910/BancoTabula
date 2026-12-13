# Change Plan — CHG-2026-12-13-001 (alineación de requisitos tras AUDIT-v1.0)

> Generated: 2026-12-13
> Source: `audits/UPSTREAM-IMPACT-AUDIT-v1.0.md` (pre-populated) + decisiones del usuario en `spec-auditor --fix`
> Change Requests: 8 (ADD: 3 · MODIFY: 5 · DEPRECATE: 0)
> Documents affected: 1 directo (`requirements/REQUIREMENTS.md`) + 3 de traza (`spec/contracts.md`, `spec/use-cases.md`, `spec/domain.md`); las specs ya están corregidas (tag `AUDIT-v1.0-resolved`)
> Estimated complexity: Medium
> REQUIREMENTS.md version: sin versión → **v1.1.0**
> Numeración: CR-006…CR-013 (CR-001…005 ya son peticiones de código en `task/TASK-DEFECTS.md`)

## Summary Table

| # | CR-ID | Type | ISO 14764 | REQ-ID | Origen | Docs | Breaking |
|---|---|---|---|---|---|---|---|
| 1 | CR-006 | MODIFY | Corrective (P3) | REQ-CREDIT-006 | AUDIT CON-001 | 1 | No (el código ya cumple) |
| 2 | CR-007 | MODIFY | Corrective (P3) | REQ-LIQ-005 | AUDIT AMB-001 | 1 | No |
| 3 | CR-008 | MODIFY | Preventive | REQ-KYC-005 | AUDIT SIL-002 | 1 | No (requiere CR-005 en el script) |
| 4 | CR-009 | MODIFY | Corrective (P3) | REQ-NFR-SEC-002 | AUDIT CON-004 | 1 | No |
| 5 | CR-010 | MODIFY | Corrective (P3) | REQ-DEMO-001 | AUDIT AMB-004 | 1 | No |
| 6 | CR-011 | ADD | Perfective | REQ-RISK-006 (nuevo) | AUDIT IMP-001 · INV-011 · ADR-010 | 2 | No (requiere CR-003) |
| 7 | CR-012 | ADD | Preventive | REQ-RISK-007 (nuevo) | AUDIT SIL-004 · ADR-010 | 2 | No (requiere CR-003) |
| 8 | CR-013 | ADD | Perfective | REQ-CREDIT-020 (nuevo) | AUDIT SIL-001 · UC-016 | 3 | No (requiere CR-004) |

## Detailed Changes

### CR-006 · MODIFY REQ-CREDIT-006
**Before:** IF the NAV is stale or the oracle is suspended THEN THE pool SHALL reject `borrow` and `withdrawCollateral`.
**After:** IF the NAV is stale or the oracle is suspended THEN THE pool SHALL reject `borrow`, and SHALL reject `withdrawCollateral` WHILE the position has obligations > 0; a withdrawal with zero obligations SHALL NOT depend on the oracle.
**Acceptance:** `Given oráculo suspendido ∧ obligaciones = 0 When withdrawCollateral(x) Then éxito` · `Given oráculo suspendido ∧ obligaciones > 0 When withdrawCollateral(x) Then OracleSuspended`
**Traza:** INV-003, UC-007 A1, WF-003, TEST-MATRIX W3/W4.

### CR-007 · MODIFY REQ-LIQ-005
**Before:** WHEN 50 % … AND the NAV drop since the position was last within LTV is moderate THE position SHALL become healthy …
**After:** WHEN `liquidate` is executed on a position whose health factor before liquidation is ≥ h\* = (1 − closeFactor) + liquidationThreshold × closeFactor × (1 + liquidationBonus) (= 0,9335 with the pilot parameters) THE position SHALL become healthy (HF ≥ 1); IF the health factor before liquidation is < h\* THEN THE bank SHALL be able to liquidate again in successive calls.
**Acceptance:** `Given LTV 80 % ∧ NAV −8 % (HF 0,9775) When liquidate(max) Then HF ≥ 1` · `Given LTV 80 % ∧ NAV −20 % (HF 0,85) When liquidate(max) Then HF < 1 ∧ se puede volver a liquidar`
**Traza:** INV-004 (derivación en `domain.md`), UC-008, TG-05, CR-001.

### CR-008 · MODIFY REQ-KYC-005
**Before:** THE deployment SHALL register the pool, the admin and the treasury as infrastructure identities (investorType 9) valid for 365 days.
**After:** THE deployment SHALL register the pool, the admin and the treasury as infrastructure identities (investorType 9) without expiry (`expiresAt = 2^64 − 1`).
**Acceptance:** `Given despliegue When warp(+10 años) Then isVerified(pool) = true`
**Traza:** ENT-001, F-02, CR-005 (código: `Deploy.s.sol:74`).

### CR-009 · MODIFY REQ-NFR-SEC-002 (estado)
**Before:** estado `active`.
**After:** estado `partial` («INV-003 con obligaciones, INV-004(b/c) e INV-006 sobre aportar y retirar pendientes de TG-02, TG-05 y TG-01»); vuelve a `active` cuando existan esos tests.
**Traza:** `spec/nfr.md`, `test/TEST-PLAN.md`.

### CR-010 · MODIFY REQ-DEMO-001
**Before:** THE EuroStablecoinMock SHALL let any address claim up to 1 000 EURd per day.
**After:** THE EuroStablecoinMock SHALL let any address claim 1 000 EURd at most once per rolling 24-hour window since that address's previous claim.
**Traza:** REQ-DEMO-005, `contracts.md` §5, TEST-MATRIX F1.

### CR-011 · ADD REQ-RISK-006: Tarifas desde su fecha efectiva
**EARS:** WHEN `FeeParams` change THE pool SHALL accrue every position's interest and custody up to the effective date at the previous rates, and SHALL apply the new rates only from that date.
**Priority:** High · **Estado:** planned (código: CR-003)
**Acceptance:** `Given 2 M de deuda durante 30 días al 3,5 % When el tipo pasa al 5,0 % y transcurren 30 días más Then interés = 2 M × (3,5 % × 30 + 5,0 % × 30) / 365 (± redondeo)`
**Traza:** INV-011, ADR-010, `contracts.md` §4.1 `setFeeParams`.

### CR-012 · ADD REQ-RISK-007: Preaviso de cambios de parámetros
**EARS:** WHEN `RISK_ROLE` schedules a change of `RiskParams` or `FeeParams` THE system SHALL make it effective only after a timelock delay of **{Q-002}**, during which the scheduled change is publicly visible on-chain.
**Priority:** High · **Estado:** planned (código: CR-003)
**Acceptance:** `Given un cambio programado When se intenta ejecutar antes del retardo Then revierte` · `Given el retardo cumplido When se ejecuta Then los parámetros nuevos rigen desde ese instante`
**Traza:** ADR-010, REQ-NFR-SEC-005, `contracts.md` §4.1 `setRiskParams`.

### CR-013 · ADD REQ-CREDIT-020: Rescate del colateral sin KYC
**EARS:** WHEN **{Q-001}** requests the release of the collateral of a borrower who is not verified and has zero obligations THE pool SHALL transfer that collateral to a verified address designated by the agent, and SHALL reduce `position.collateral` and `totalCollateral` by the same amount; IF the borrower has obligations > 0 or the destination is not verified THEN THE pool SHALL reject the release.
**Priority:** High · **Estado:** planned (código: CR-004)
**Acceptance:** UC-016 (principal y A1-A3).
**Traza:** UC-016, WF-002 (Bloqueada → SinKYC), INV-007, INV-010, REQ-CREDIT-019.

## Clarificaciones pendientes

| Q | CR | Pregunta |
|---|---|---|
| Q-001 | CR-013 | ¿Qué rol ejecuta el rescate del colateral? |
| Q-002 | CR-012 | ¿Cuál es el retardo del timelock? |

## Execution Order
1. `requirements/REQUIREMENTS.md`: MODIFY (CR-006…010), después ADD (CR-011…013); se actualizan el resumen, la traza a código (§14) y la versión 1.1.0.
2. `spec/contracts.md`, `spec/use-cases.md` y `spec/domain.md`: sustituir «(propuesto) REQ-CREDIT-020» y añadir REQ-RISK-006/007 donde se citan INV-011 y ADR-010.
3. `spec/CHANGELOG.md` (nuevo).
