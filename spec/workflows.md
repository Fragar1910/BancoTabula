# Workflows · Banco Tabula

> Generado por `sdd:import` el 2026-12-13 desde `specs/diagramas/flujo-credito.mmd` y `estados-posicion.mmd`. [IMPORTED]
> Los diagramas originales (`.mmd`, `.svg`, `.png`) siguen siendo la fuente visual.

## WF-001 Crédito 24/7 (viernes 19:00, T2 cerrado)

| Paso | Actor → Destino | Acción | UC | REQ |
|---|---|---|---|---|
| 1 | Banco → IdentityRegistry | `registerIdentity(empresa)` tras el KYB | UC-001 | REQ-KYC-001 |
| 2 | Banco → Pool | `setCreditLine(empresa, 5 M€)` con comisión de apertura del 0,20 % | UC-002 | REQ-CREDIT-001, REQ-FEE-003 |
| 3-4 | Prestatario → Web → BTMF | aportar 10 M BTMF y `approve(pool)` | UC-003 | — |
| 5-7 | Web → Pool → IR / BTMF | `depositCollateral(10 M)` → `isVerified` → `transferFrom` con whitelist | UC-003 | REQ-CREDIT-002, REQ-TOKEN-001 |
| 8-9 | Prestatario → Web → Pool | `borrow(2 M)` | UC-004 | REQ-CREDIT-004, REQ-CREDIT-005 |
| 10 | Pool → Oráculo | `getNAV()`, que revierte si está caducado o suspendido | UC-004 | REQ-CREDIT-006 |
| 11 | Pool | comprobación de `debt + fees ≤ 80 %` y `≤ línea` | UC-004 | INV-002 |
| 12 | Pool → EUR | `transfer(pool → empresa, 2 M)` | UC-004 | — |
| — | Pool | devengo por segundo: interés 3,5 % y custodia 0,05 % | UC-005 | REQ-FEE-001, REQ-FEE-002 |
| **alt A** | Oráculo → Banco | `CircuitBreakerTripped` (salto > 0,5 %) | UC-009 | REQ-ORACLE-003 |
| | Banco → Oráculo | `resume()` tras la revisión | UC-010 | REQ-ORACLE-005 |
| | Banco → Pool | `liquidate(empresa)`: paga el 50 % y recibe BTMF + 2 % | UC-008 | REQ-LIQ-003, REQ-LIQ-004 |
| **alt B** (lunes) | Prestatario → Pool | `repay(máx.)`: comisiones a la cuenta `treasury`, deuda al pool | UC-006 | REQ-CREDIT-007 |
| | Prestatario → Pool | `withdrawCollateral(10 M)` | UC-007 | REQ-CREDIT-008 |

## WF-002 Ciclo de vida de la posición (máquina de estados)

| Estado origen | Evento / guarda | Estado destino | REQ |
|---|---|---|---|
| — | inicio | SinKYC | — |
| SinKYC | `registerIdentity` | Verificada | REQ-KYC-001 |
| Verificada | `removeIdentity` / KYC caducado | SinKYC | REQ-KYC-002, REQ-KYC-003 |
| Verificada | `setCreditLine` | ConLinea | REQ-CREDIT-001 |
| ConLinea | `depositCollateral` | Colateralizada | REQ-CREDIT-002 |
| Colateralizada | `borrow` (≤ LTV 80 %) | Endeudada | REQ-CREDIT-004 |
| Endeudada | devengo de interés y custodia | Endeudada | REQ-FEE-001, REQ-FEE-002 |
| Endeudada | baja el NAV · deuda > 80 % | EnRiesgo | REQ-LIQ-001 |
| EnRiesgo | deuda > 85 % (HF < 1) | Liquidable | REQ-LIQ-001 |
| EnRiesgo | `repay` parcial / más colateral | Endeudada | REQ-CREDIT-007 |
| Liquidable | `liquidate` (50 % + bonus 2 %) | Endeudada | REQ-LIQ-002…005 |
| Endeudada | `repay` total | Colateralizada | REQ-CREDIT-007 |
| Colateralizada | `withdrawCollateral` | ConLinea | REQ-CREDIT-008 |

### Transiciones adicionales encontradas en el código (reverse-engineer) [IMPLICIT-RULE]

| Estado origen | Evento / guarda | Estado destino | REQ |
|---|---|---|---|
| ConLinea | solo comisión de apertura y sin colateral ⇒ HF = 0 | ConLinea (no es Liquidable: sin colateral no hay nada que liquidar; ver ENT-005) | REQ-FEE-007 · IR-01 |
| Endeudada | `withdrawCollateral` parcial que mantiene el LTV ≤ 80 % | Endeudada | REQ-CREDIT-011 |
| Cualquiera con posición | KYC caducado o `removeIdentity` | **Bloqueada**: solo `repay` y `liquidate` | REQ-CREDIT-019 · IR-02 |
| Bloqueada | renovación del KYC (`registerIdentity`) | estado según ENT-005 | REQ-KYC-001 |
| Bloqueada | obligaciones = 0 ∧ rescate (UC-016) | SinKYC | (propuesto) REQ-CREDIT-020 · AUDIT SIL-001 |
| Liquidable | `liquidate` con caída profunda (HF sigue < 1) | Liquidable | IR-13 |
| Liquidable | `liquidate` que agota el colateral | Incobrable (`BadDebt`) | REQ-LIQ-007 · IR-14 |
| Incobrable | **pendiente**: write-off, devengo y reclamación fuera de cadena (AUDIT SIL-003, deferred) | — | — |

Los nombres de estado siguen la lista canónica de `spec/domain.md` ENT-005. `EnRiesgo` (en la tabla principal, heredada del diagrama) **no es un estado canónico**: es el indicador de UI LTV usado > 80 % con HF ≥ 1. *(AUDIT SEM-002)*

## WF-003 Ciclo del oráculo [INFERRED]

| Estado | Evento | Destino | Efecto en el pool |
|---|---|---|---|
| Válido | `updateNAV` con desviación ≤ 0,5 % | Válido | — |
| Válido | `updateNAV` con desviación > 0,5 % | Suspendido (el NAV nuevo se guarda) | `borrow`, `withdrawCollateral` con obligaciones y `liquidate` revierten; sin obligaciones, la retirada procede (INV-003) |
| Válido | pasa `heartbeat` sin publicar | Caducado | ídem |
| Válido | `suspend()` del guardián | Suspendido | ídem |
| Suspendido / Caducado | `resume()` del guardián | Válido si `now ≤ updatedAt + heartbeat`; si no, Caducado hasta un nuevo `updateNAV` (⚠ la implementación actual revalida: TASK-DEF-001) | se reanuda si es Válido |
| Caducado | `updateNAV` | Válido o Suspendido | — |
