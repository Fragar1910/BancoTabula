# Matriz de pruebas · Oráculo NAV

> reverse-engineer, 2026-12-13. NAV previo 1,00 · heartbeat 1 día (fixture) · desviación máxima 50 bps.

| # | Acción | Valor | Tiempo | Esperado | Test |
|---|---|---|---|---|---|
| O1 | `updateNAV` | 1,0004 (+4 bps) | t0 | válido, `getNAV` = 1,0004 | ✅ `test_SmallUpdateAccepted` |
| O2 | `updateNAV` | 1,0050 (+50 bps, frontera) | t0 | válido (la condición es `>`, no `≥`) | ⬜ |
| O3 | `updateNAV` | 1,0051 (+51 bps) | t0 | suspendido | ⬜ |
| O4 | `updateNAV` | 0,99 (−100 bps) | t0 | suspendido; `getNAV` revierte; `resume` → 0,99 | ✅ `test_CircuitBreakerOnJump` |
| O5 | — | — | t0 + 1 día | válido (frontera `>`) | ⬜ |
| O6 | — | — | t0 + 1 día + 1 s | `StaleNAV` | ✅ `test_RevertWhen_Stale` |
| O7 | `updateNAV` por un no publicador | — | — | AccessControl | ✅ `test_RevertWhen_NotPublisher` |
| O8 | `updateNAV` | 0 | — | `ZeroNAV` | ⬜ |
| O9 | `resume` con NAV caducado | — | t0 + 2 días | válido (IR-06) | ⬜ TG-09 |
| O10 | `suspend` del guardián | — | — | suspendido, sin evento | ⬜ |
| O11 | `setConfig` | heartbeat 0 / desviación 0 / desviación 10 001 | — | `InvalidConfig` | ⬜ |
