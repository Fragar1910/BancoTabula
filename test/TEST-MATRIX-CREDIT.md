# Matriz de pruebas · Crédito (CollateralLendingPool)

> reverse-engineer, 2026-12-13. ✅ = test existente · ⬜ = escenario propuesto (TEST-PLAN §3). Valores con los parámetros del piloto, NAV = 1,00.

## borrow(amount): colateral 10 M, línea L, comisiones F

| # | L | F | amount | NAV | Pausa | KYC | Esperado | Test |
|---|---|---|---|---|---|---|---|---|
| B1 | 5 M | 10 000 | 5 M | válido | no | sí | OK; `maxBorrow` = 8 M | ✅ `test_BorrowWithinLimits` |
| B2 | 5 M | 10 000 | 5 M + 1 | válido | no | sí | `CreditLimitExceeded` | ✅ `test_RevertWhen_AboveCreditLine` |
| B3 | 9 M | 18 000 | 8 M | válido | no | sí | `LTVExceeded` | ✅ `test_RevertWhen_AboveLTV` |
| B4 | 9 M | 18 000 | 8 M − 18 000 (límite) | válido | no | sí | OK | ✅ `test_RevertWhen_AboveLTV` |
| B5 | 20 M | 40 000 | fuzz [1, 20 M] | válido | no | sí | éxito ⇒ obligaciones ≤ `maxBorrow` | ✅ `testFuzz_…` |
| B6 | 5 M | — | 1 | caducado | no | sí | revierte (`StaleNAV`) | ✅ `test_RevertWhen_OracleStale` |
| B7 | 5 M | — | 1 | suspendido | no | sí | `OracleSuspended` | ⬜ |
| B8 | 5 M | — | 1 000 | válido | **sí** | sí | `EnforcedPause` | ✅ `test_PauseBlocksBorrowButAllowsRepay` |
| B9 | — | — | 1 | válido | no | **no** | `NotVerified` | ✅ `test_RevertWhen_BorrowerNotVerified` |
| B10 | 30 M | — | > caja | válido | no | sí | `InsufficientLiquidity` | ⬜ |
| B11 | 5 M | — | 0 | válido | no | sí | `ZeroAmount` | ⬜ |

## withdrawCollateral(shares)

| # | Colateral | Obligaciones | shares | NAV | Pausa | KYC | Esperado | Test |
|---|---|---|---|---|---|---|---|---|
| W1 | 10 M | 4,01 M | 5 M | válido | no | sí | `LTVExceeded` (mínimo 5,0125 M) | ✅ `test_WithdrawKeepsLTV` |
| W2 | 10 M | 4,01 M | 4 M | válido | no | sí | OK | ✅ `test_WithdrawKeepsLTV` |
| W3 | 10 M | 0 | 10 M | cualquiera | no | sí | OK (no consulta el NAV) | ✅ `test_FullCycleRepayAndWithdraw` |
| W4 | 10 M | > 0 | 1 | suspendido | no | sí | `OracleSuspended` | ⬜ TG-02 |
| W5 | 10 M | — | 1 | válido | **sí** | sí | `EnforcedPause` | ⬜ TG-01 |
| W6 | 10 M | — | 1 | válido | no | **no** | `NotVerified` (colateral bloqueado) | ⬜ TG-03 |
| W7 | 10 M | — | 10 M + 1 | — | no | sí | `InsufficientCollateral` | ⬜ |

## liquidate(borrower, repay): colateral 1 M, obligaciones 800 000

| # | ΔNAV | Oráculo | Rol | HF antes | Esperado | Test |
|---|---|---|---|---|---|---|
| L1 | 0 % | válido | liquidador | ≥ 1 | `PositionHealthy` | ✅ `test_LiquidationAfterNAVDrop` |
| L2 | −8 % | reanudado | liquidador | < 1 | paga 400 000, `seized` = 400 000 × 1,02 / 0,92, HF ≥ 1 | ✅ `test_LiquidationAfterNAVDrop` |
| L3 | — | — | cliente | — | AccessControl | ✅ `test_RevertWhen_LiquidatorWithoutRole` |
| L4 | −8 % | **suspendido** | liquidador | < 1 | `OracleSuspended` | ⬜ TG-06 |
| L5 | −40 % | reanudado | liquidador | ≪ 1 | HF sigue < 1 tras el 50 % | ⬜ TG-05 |
| L6 | −60 % | reanudado | liquidador | ≪ 1 | colateral → 0 ⇒ `BadDebt` | ⬜ TG-05 |
| L7 | — | válido | liquidador | 0 (solo comisión) | paga comisión, `seized` = 0, `BadDebt` | ⬜ TG-13 |
| L8 | −8 % | reanudado | liquidador, pool en pausa | < 1 | OK (no se bloquea con la pausa) | ⬜ |

## Parámetros (setRiskParams / setFeeParams)

| # | Campo | Valor frontera | Esperado | Test |
|---|---|---|---|---|
| P1 | ltv ≥ umbral | 8 600 / 8 500 | `InvalidParams` | ✅ `test_RevertWhen_InvalidRiskParams` |
| P2 | ltv | 0 | `InvalidParams` | ⬜ |
| P3 | umbral × (1 + bonus) | 9 800 × 1,02 ≥ 10 000 | `InvalidParams` | ⬜ |
| P4 | bonus | 1 001 | `InvalidParams` | ⬜ |
| P5 | closeFactor | 999 / 10 001 | `InvalidParams` | ⬜ |
| P6 | referenceRate / spread / origination / custody | 2 001 / 1 001 / 201 / 101 | `InvalidParams` | ⬜ TG-10 |
| P7 | cualquier campo | llamante sin `RISK_ROLE` | AccessControl | ⬜ TG-10 |
