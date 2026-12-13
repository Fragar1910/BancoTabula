# FASE-1: Identidad y token del fondo [RETROACTIVE]

> IdentityRegistry y MMFShareToken (ERC-3643 simplificado).
> Requisitos: REQ-KYC-001…006, REQ-TOKEN-001…009, REQ-OPS-004 · Decisiones: ADR-001 · Depende de: FASE —

## Mapa fuente → test

| Fuente | Test |
|---|---|
| `web3/src/IdentityRegistry.sol` | [NO-TEST] (vía fixture; caducidad en MMFShareToken.t.sol) |
| `web3/src/MMFShareToken.sol:95-105` | web3/test/MMFShareToken.t.sol |
| `web3/src/MMFShareToken.sol:52-82` | web3/test/MMFShareToken.t.sol |
| `web3/src/MMFShareToken.sol:87-91` | web3/test/MMFShareToken.t.sol (test_FreezeBlocksTransfers) |

## Tareas

Ver `task/TASK-FASE-1.md` (4 tareas retroactivas).
