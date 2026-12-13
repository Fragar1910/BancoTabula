# Plan de implementación (reconstruido) · Banco Tabula

> Generado por `sdd:reverse-engineer` (fase 8) el 2026-12-13. Todas las fases están **completadas** (retroactivas); commit base `cdc113c`.

| Fase | Título | Depende de | Ficheros | Tests | Estado |
|---|---|---|---|---|---|
| [FASE-1](fases/FASE-1.md) | Identidad y token del fondo | — | 3 | MMFShareToken.t.sol | ✅ retroactiva |
| [FASE-2](fases/FASE-2.md) | Oráculo del NAV | — | 3 | NAVOracle.t.sol | ✅ retroactiva |
| [FASE-3](fases/FASE-3.md) | Pool de crédito con colateral | 1, 2 | 1 | CollateralLendingPool.t.sol, Base.t.sol | ✅ retroactiva |
| [FASE-4](fases/FASE-4.md) | Despliegue y utilidades de demo | 1, 2, 3 | 6 | CollateralLendingPool.t.sol (test_DemoOnboarding) | ✅ retroactiva |
| [FASE-5](fases/FASE-5.md) | Web dApp | 3, 4 (ABIs) | 7 | [NO-TEST] | ✅ retroactiva |

## Trabajo pendiente (no retroactivo)

Lo deriva `findings/FINDINGS-REPORT.md` y se canalizará con `/sdd:req-change` o `/sdd:task-generator` tras validar los requisitos `[INFERRED]` y `[IMPLICIT-RULE]`.
