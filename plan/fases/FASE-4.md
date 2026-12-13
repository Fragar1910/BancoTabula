# FASE-4: Despliegue y utilidades de demo [RETROACTIVE]

> EURd con grifo, DemoOnboarding y scripts de despliegue y exportación.
> Requisitos: REQ-DEMO-001…005, REQ-KYC-005, REQ-OPS-005, REQ-RISK-004, REQ-ORACLE-006, REQ-NFR-DEP-001 · Decisiones: ADR-007, ADR-008, ADR-009 · Depende de: FASE 1, 2, 3

## Mapa fuente → test

| Fuente | Test |
|---|---|
| `web3/src/EuroStablecoinMock.sol` | [NO-TEST] |
| `web3/src/demo/DemoOnboarding.sol` | web3/test/CollateralLendingPool.t.sol (test_DemoOnboarding) |
| `web3/script/Deploy.s.sol` | [NO-TEST] |
| `web3/update-abi.sh, web3/anvil-local.sh` | [NO-TEST] |

## Tareas

Ver `task/TASK-FASE-4.md` (4 tareas retroactivas).
