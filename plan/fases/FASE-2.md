# FASE-2: Oráculo del NAV [RETROACTIVE]

> NAVOracle con heartbeat, cortacircuitos y guardián.
> Requisitos: REQ-ORACLE-001…012 · Decisiones: ADR-002 · Depende de: FASE —

## Mapa fuente → test

| Fuente | Test |
|---|---|
| `web3/src/NAVOracle.sol:48-60` | web3/test/NAVOracle.t.sol |
| `web3/src/NAVOracle.sol:56-72` | web3/test/NAVOracle.t.sol (test_CircuitBreakerOnJump) |
| `web3/src/NAVOracle.sol:74-86` | web3/test/NAVOracle.t.sol (test_RevertWhen_Stale) |
| `web3/script/PublishNAV.s.sol` | [NO-TEST] |

## Tareas

Ver `task/TASK-FASE-2.md` (4 tareas retroactivas).
