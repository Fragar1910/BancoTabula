# FASE-3: Pool de crédito con colateral [RETROACTIVE]

> CollateralLendingPool: líneas, colateral, préstamo, devengo, comisiones, liquidación y pausa.
> Requisitos: REQ-CREDIT-001…019, REQ-FEE-001…007, REQ-LIQ-001…009, REQ-RISK-001…005, REQ-OPS-001/003 · Decisiones: ADR-003, ADR-004, ADR-005 · Depende de: FASE 1, 2

## Mapa fuente → test

| Fuente | Test |
|---|---|
| `web3/src/CollateralLendingPool.sol:143-149,396-413` | web3/test/CollateralLendingPool.t.sol (test_RevertWhen_InvalidRiskParams) |
| `web3/src/CollateralLendingPool.sol:157-168` | web3/test/CollateralLendingPool.t.sol (test_LenderWithdrawsOnlyIdleCash) |
| `web3/src/CollateralLendingPool.sol:171-184` | web3/test/CollateralLendingPool.t.sol (test_BorrowWithinLimits) |
| `web3/src/CollateralLendingPool.sol:196-205,230-245` | web3/test/CollateralLendingPool.t.sol (test_WithdrawKeepsLTV) |
| `web3/src/CollateralLendingPool.sol:207-221` | web3/test/CollateralLendingPool.t.sol (B1–B9, fuzz) |
| `web3/src/CollateralLendingPool.sol:340-365` | web3/test/CollateralLendingPool.t.sol (test_RevenueModelExampleFromWord) |
| `web3/src/CollateralLendingPool.sol:223-228,367-383` | web3/test/CollateralLendingPool.t.sol (test_RevenueModelExampleFromWord) |
| `web3/src/CollateralLendingPool.sol:249-277` | web3/test/CollateralLendingPool.t.sol (test_LiquidationAfterNAVDrop) |
| `web3/src/CollateralLendingPool.sol:186-192` | web3/test/CollateralLendingPool.t.sol (test_PauseBlocksBorrowButAllowsRepay) |
| `web3/src/CollateralLendingPool.sol:281-336` | web3/test/CollateralLendingPool.t.sol (positionOf en varios tests) |

## Tareas

Ver `task/TASK-FASE-3.md` (10 tareas retroactivas).
