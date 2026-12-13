# Análisis de los tests · reverse-engineer fase 4

> Generado: 2026-12-13. Ejecución: `forge test` con Foundry 1.3.5, **28/28 pasan**.

## 1. Fixture (`Base.t.sol`) → precondiciones

- Actores: `bank` (admin con todos los roles y KYC tipo 9), `treasury` (sin KYC), `client` (KYC tipo 1, 365 días), `outsider` (sin KYC).
- Oráculo: NAV 1,00, **heartbeat de 1 día** (no de 7) y desviación de 50 bps.
- Pool con los parámetros del piloto, 20 M EURd de liquidez y línea del cliente de 5 M (apertura de 10 000 ya en `feesOwed`).
- El cliente tiene 10 M BTMF, 1 M EURd y `approve` máximo al pool.

## 2. Mapa test → comportamiento → requisito / invariante

| Test | Aserción clave | REQ / INV |
|---|---|---|
| `test_RevertWhen_BorrowerNotVerified` | `borrow` de un no verificado → `NotVerified` | REQ-CREDIT-004 (guarda), INV-001 |
| `test_RevertWhen_CreditLineToNotVerified` | `setCreditLine(outsider)` → `NotVerified` | REQ-CREDIT-001, INV-001 |
| `test_BorrowWithinLimits` | préstamo de 5 M recibido; `feesOwed` = 10 000; `maxBorrow` = 8 M | REQ-CREDIT-003/004/005, REQ-FEE-003 |
| `test_RevertWhen_AboveCreditLine` | 5 M + 1 → `CreditLimitExceeded` | REQ-CREDIT-005 |
| `test_RevertWhen_AboveLTV` | 8 M con 18 000 de comisiones revierte; 8 M − 18 000 pasa (límite exacto) | REQ-CREDIT-004, INV-002 |
| `testFuzz_ObligationsNeverAboveLTV` | ∀ importe ∈ [1, 20 M]: si `borrow` tiene éxito, `debt + fees ≤ maxBorrow` | **INV-002** |
| `test_RevenueModelExampleFromWord` | 1 año: interés 70 000, margen 30 000, comisiones 15 000, total 45 000; la tesorería recibe 15 000 | **INV-005**, REQ-FEE-001/002/004, REQ-CREDIT-007 |
| `test_WithdrawKeepsLTV` | retirar 5 M con 4,01 M de obligaciones revierte; 4 M pasa | REQ-CREDIT-008 (IR-11) |
| `test_FullCycleRepayAndWithdraw` | 30 días, nuevo NAV, devolver todo, retirar todo → el cliente recupera 10 M | REQ-CREDIT-007/008, UC-006/007 |
| `test_LiquidationAfterNAVDrop` | sano → revierte; NAV −8 % → cortacircuitos → `resume` → HF < 1 → liquidar 50 % → obligaciones 400 000 y HF ≥ 1 | **INV-004**, REQ-LIQ-001…005, REQ-ORACLE-003/005 |
| `test_RevertWhen_LiquidatorWithoutRole` | el cliente llama a `liquidate` → revierte | REQ-LIQ-002 |
| `test_PauseBlocksBorrowButAllowsRepay` | en pausa: `borrow` → `EnforcedPause`; `repay` pasa | **INV-006** (parcial), REQ-OPS-001 |
| `test_RevertWhen_OracleStale` | +2 días → `borrow` revierte | **INV-003** (parcial), REQ-CREDIT-006 |
| `test_RevertWhen_InvalidRiskParams` | LTV 86 % > umbral 85 % → `InvalidParams` | REQ-RISK-002 |
| `test_LenderWithdrawsOnlyIdleCash` | retirar 16 M con 15,01 M de caja revierte; 15 M pasa | REQ-CREDIT-009 (IR-19) |
| `test_DemoOnboarding` | visitante verificado con 10 000 BTMF y línea de 5 000; segunda alta revierte | REQ-DEMO-002 (IR-21) |
| `test_TransferBetweenVerified` | cliente → banco: correcto | REQ-TOKEN-001 |
| `test_RevertWhen_ReceiverNotVerified` | → `NotVerified(outsider)` | REQ-TOKEN-001, INV-001 |
| `test_RevertWhen_MintToNotVerified` | `mint(outsider)` → `NotVerified` | REQ-TOKEN-001/002 |
| `test_RevertWhen_KYCExpired` | tras 365 días + 1 s: transferencia → `NotVerified(bank)` | REQ-KYC-002 |
| `test_FreezeBlocksTransfers` | congelado → `AccountFrozen`; `canTransfer = false` | REQ-TOKEN-003/006 |
| `test_ForcedTransferIgnoresFreeze` | congelado → `forcedTransfer` correcto | REQ-TOKEN-004 (IR-07) |
| `test_PauseBlocksTransfers` | token en pausa → `EnforcedPause` | REQ-TOKEN-005 |
| `test_RevertWhen_NonAgentMints` | el cliente hace `mint` → revierte | REQ-TOKEN-002 |
| `test_SmallUpdateAccepted` | +0,04 % → `getNAV` = nuevo valor | REQ-ORACLE-001 |
| `test_CircuitBreakerOnJump` | −1 % → suspendido → `getNAV` revierte → `resume` → `getNAV` = 0,99 | REQ-ORACLE-003/004/005 |
| `test_RevertWhen_Stale` | +1 día + 1 s → `getNAV` revierte | REQ-ORACLE-002 |
| `test_RevertWhen_NotPublisher` | el cliente llama a `updateNAV` → revierte | REQ-ORACLE-001 |

## 3. Cobertura por contrato (funciones externas que cambian estado)

| Contrato | Funciones | Con test | Sin test |
|---|---|---|---|
| CollateralLendingPool | 13 | 10 | `setFeeParams`, `setTreasury`, `unpause` |
| MMFShareToken | 8 (incl. `transfer`) | 5 | `burn`, `unpause`, `setIdentityRegistry` |
| NAVOracle | 4 | 2 | `suspend`, `setConfig` |
| IdentityRegistry | 2 | 1 (vía fixture) | `removeIdentity` |
| EuroStablecoinMock | 2 | 1 (`mint`, vía fixture) | `faucet` (cooldown) |
| DemoOnboarding | 2 | 1 | `setEnabled`, `onboard` con la demo desactivada |

## 4. Lagunas de test (entrada para `test-planner`)

| ID | Comportamiento sin cubrir | Relacionado |
|---|---|---|
| TG-01 | `withdrawCollateral` y `depositCollateral` en pausa (INV-006 solo prueba `borrow`) | IR-10, INV-006 |
| TG-02 | `withdrawCollateral` con el oráculo suspendido o el NAV caducado (INV-003 solo prueba `borrow` caducado) | INV-003 |
| TG-03 | `removeIdentity` con posición abierta y colateral bloqueado | IR-02 |
| TG-04 | Caducidad de la identidad del pool | IR-03 |
| TG-05 | Liquidación con caída profunda: el HF sigue < 1 tras el 50 %, y deuda incobrable | IR-13, IR-14 |
| TG-06 | Liquidación con el oráculo suspendido → revierte | IR-12 |
| TG-07 | Devengo con varias interacciones: capitalización frente a interés simple | IR-04 |
| TG-08 | Custodia devengada con el oráculo suspendido (`latestNAV` sin validar) | IR-05 |
| TG-09 | `resume()` reinicia la caducidad | IR-06 |
| TG-10 | Límites de `setFeeParams` (REQ-RISK-003): ningún test | REQ-RISK-003 |
| TG-11 | Grifo: cooldown de 24 h | REQ-DEMO-001 |
| TG-12 | `repay` por un tercero | IR-17 |
| TG-13 | Posición solo con línea: HF = 0 y liquidable | IR-01 |
| TG-14 | Paridad entre `simulator.ts` y el contrato para el mismo escenario | SD-01…07 |
| TG-15 | Web: 0 tests de componentes y e2e | REQ-WEB-* |
