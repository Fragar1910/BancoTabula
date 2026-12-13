# Plan de pruebas · Banco Tabula

> Generado por `sdd:reverse-engineer` (fase 7) el 2026-12-13. Base: `reverse-engineering/TEST-ANALYSIS.md`.
> Para refinarlo después: `/sdd:test-planner`.

## 1. Estrategia

| Nivel | Herramienta | Alcance | Estado |
|---|---|---|---|
| Unitario e integración de contratos | Foundry (`forge test`), fixture `Base.t.sol` | 6 contratos | **28 tests, 28/28 pasan** (Foundry 1.3.5, 2026-12-13) |
| Fuzz | Foundry, 256 ejecuciones (`foundry.toml [fuzz]`) | INV-002 | 1 test |
| Invariantes (stateful fuzz) | Foundry `invariant_*` | INV-007…010 | **no existe** |
| Paridad simulación ↔ contrato | Vitest (TS) + vectores generados con Foundry | `simulator.ts` | **no existe** |
| Componentes web | Vitest + Testing Library | `components/demo/*` | **no existe** |
| E2E | Playwright contra Anvil (`anvil-local.sh`) | UC-012, UC-013 | **no existe** |
| Manual (presentación) | Checklist | `/demo` en las 3 pestañas | ver §5 |

Criterio de salida (piloto): 100 % de los REQ Critical con al menos un test automático; INV-001…006 con test positivo y negativo; 0 diferencias de paridad sin justificar.

## 2. Tests existentes → requisitos

El mapa completo está en `reverse-engineering/TEST-ANALYSIS.md` §2. Resumen de cobertura de los **requisitos Critical** (21):

| REQ Critical | Test(s) | Cobertura |
|---|---|---|
| REQ-KYC-001 | fixture (`registerIdentity`) | indirecta |
| REQ-KYC-002 | `test_RevertWhen_KYCExpired` | ✅ |
| REQ-TOKEN-001 | `test_RevertWhen_ReceiverNotVerified`, `test_RevertWhen_MintToNotVerified` | ✅ |
| REQ-ORACLE-001 | `test_SmallUpdateAccepted`, `test_RevertWhen_NotPublisher` | ✅ |
| REQ-ORACLE-002 | `test_RevertWhen_Stale` | ✅ |
| REQ-ORACLE-003 | `test_CircuitBreakerOnJump` | ✅ |
| REQ-ORACLE-004 | `test_CircuitBreakerOnJump` | ✅ |
| REQ-CREDIT-001 | `test_RevertWhen_CreditLineToNotVerified` | ✅ |
| REQ-CREDIT-002 | `test_BorrowWithinLimits` (camino feliz); el rechazo de no verificados **no se prueba** | ⚠ parcial |
| REQ-CREDIT-003 | `test_BorrowWithinLimits` (`maxBorrow`) | ✅ |
| REQ-CREDIT-004 | `test_RevertWhen_AboveLTV`, `testFuzz_ObligationsNeverAboveLTV` | ✅ |
| REQ-CREDIT-005 | `test_RevertWhen_AboveCreditLine` | ✅ |
| REQ-CREDIT-006 | `test_RevertWhen_OracleStale` (solo `borrow` con NAV caducado) | ⚠ parcial |
| REQ-CREDIT-008 | `test_FullCycleRepayAndWithdraw` | ✅ |
| REQ-CREDIT-011 | `test_WithdrawKeepsLTV` | ✅ |
| REQ-FEE-001 | `test_RevenueModelExampleFromWord` | ✅ |
| REQ-LIQ-001 | `test_LiquidationAfterNAVDrop` | ✅ |
| REQ-LIQ-002 | `test_LiquidationAfterNAVDrop` (sana → revierte), `test_RevertWhen_LiquidatorWithoutRole` | ✅ |
| REQ-RISK-001 | **ninguno** (solo se prueba con el rol correcto) | ❌ |
| REQ-RISK-002 | `test_RevertWhen_InvalidRiskParams` (un caso) | ⚠ parcial |
| REQ-OPS-001 | `test_PauseBlocksBorrowButAllowsRepay` (no prueba `withdraw`) | ⚠ parcial |

**Cobertura de los Critical:** 15 completos, 4 parciales y 1 sin test; REQ-KYC-001 solo se ejercita a través del fixture.

## 3. Escenarios nuevos recomendados (BDD)

Prioridad P1 = antes del piloto; P2 = deseable; P3 = mejora.

```gherkin
# TG-01 · INV-006 / REQ-OPS-001, REQ-OPS-003 · P1
Scenario: La pausa bloquea aportar y retirar, pero no devolver ni liquidar
  Given un cliente con 10 M BTMF aportados y 1 M de deuda
  And el guardián ha pausado el pool
  When el cliente llama a depositCollateral(1) o withdrawCollateral(1)
  Then la operación revierte con EnforcedPause
  And repay(cliente, max) tiene éxito

# TG-02 · INV-003 / REQ-CREDIT-006 · P1
Scenario: No se retira colateral con el oráculo suspendido
  Given un cliente con deuda y el oráculo suspendido por un salto del 1 %
  When el cliente llama a withdrawCollateral(1)
  Then revierte con OracleSuspended

# TG-03 · REQ-CREDIT-019 · P1
Scenario: Baja de KYC con posición abierta
  Given un cliente con colateral y deuda
  When el agente llama a removeIdentity(cliente)
  Then borrow, depositCollateral y withdrawCollateral revierten con NotVerified
  And repay(cliente, max) tiene éxito
  And el banco puede liquidar si HF < 1

# TG-04 · REQ-KYC-005 / IR-03 · P1
Scenario: Caduca la identidad del pool
  Given la identidad del pool caduca (warp de 365 días + 1 s)
  When un cliente verificado llama a depositCollateral
  Then revierte con NotVerified(pool)

# TG-05 · INV-004 / IR-13 / REQ-LIQ-007 · P1
Scenario: Caída profunda: la liquidación del 50 % no restaura la salud y puede dejar deuda incobrable
  Given una posición al 80 % de LTV
  When el NAV cae un 40 %, el guardián reanuda y el banco liquida
  Then el HF sigue < 1 tras la primera liquidación
  And tras liquidaciones sucesivas se emite BadDebt cuando el colateral llega a 0

# TG-06 · REQ-LIQ-006 · P2
Scenario: Con el oráculo suspendido no se puede liquidar
  Given una posición con HF < 1 y el oráculo suspendido
  When el banco llama a liquidate
  Then revierte con OracleSuspended

# TG-07 · REQ-FEE-005 / IR-04 · P2
Scenario: Capitalización por interacción
  Given 2 M de deuda durante un año
  When se hacen 12 interacciones mensuales frente a ninguna
  Then el interés con interacciones es mayor que 70 000 € y la diferencia queda documentada

# TG-08 · REQ-FEE-006 / IR-05 · P2
Scenario: Custodia con NAV suspendido
  Given el oráculo suspendido tras un salto a 2,0 €
  When pasa un día y el cliente devuelve
  Then la custodia devengada se calcula con 2,0 € (comportamiento actual, a revisar)

# TG-09 · REQ-ORACLE-010 / IR-06 · P1
Scenario: resume() reinicia la caducidad
  Given un NAV caducado (heartbeat + 1 s)
  When el guardián llama a resume() sin publicar
  Then getNAV() devuelve el NAV antiguo (comportamiento actual, a revisar)

# TG-10 · REQ-RISK-001, REQ-RISK-003 · P1
Scenario Outline: Límites de tarifas y permisos
  When <caller> llama a setFeeParams(<params>)
  Then <resultado>
  Examples:
    | caller  | params                 | resultado              |
    | cliente | piloto                 | AccessControl revert   |
    | banco   | referenceRate = 2 001  | InvalidParams          |
    | banco   | spread = 1 001         | InvalidParams          |
    | banco   | origination = 201      | InvalidParams          |
    | banco   | custody = 101          | InvalidParams          |

# TG-11 · REQ-DEMO-005 · P3
Scenario: Cooldown del grifo
  Given un visitante que ha usado faucet()
  When vuelve a llamar antes de 24 h
  Then revierte con FaucetCooldown

# TG-12 · REQ-CREDIT-013 · P3
Scenario: Un tercero devuelve por el cliente
  When el banco llama a repay(cliente, max) con sus EURd
  Then la deuda del cliente queda a 0 y los fondos salen del banco

# TG-13 · REQ-FEE-007 / IR-01 · P2
Scenario: Línea sin colateral
  Given un visitante recién dado de alta (línea de 5 000, apertura de 10)
  Then healthFactor = 0 y positionOf.availableToBorrow = 0

# TG-14 · REQ-WEB-002 / ADR-006 · P1
Scenario: Paridad entre simulación y contrato
  Given el mismo escenario (alta, aportar 10 M, disponer 5 M, 3 días, NAV −0,6 %, resume, devolver)
  When se ejecuta en simulator.ts y en Foundry
  Then debt, feesOwed y HF coinciden con tolerancia ≤ 0,01 €

# TG-15 · REQ-WEB-* · P2
Scenario: E2E de la demo on-chain en Anvil
  Given Anvil con Deploy.s.sol y la web conectada a 31337
  When el usuario hace alta → aportar → disponer → grifo → devolver → retirar
  Then cada paso muestra un toast de éxito y el panel refleja la posición
```

## 4. Rendimiento

No se ha detectado configuración de rendimiento ni ningún NFR cuantitativo más allá de «minutos» (REQ-NFR-AVL-001), así que no se genera `PERF-SCENARIOS.md`. Para medir el gas, recomendación: `forge test --gas-report` como línea base.

## 5. Checklist manual de la presentación (15/12/2026)

- [ ] `/` carga con los parámetros correctos (ojo: la landing dice «24 h», y en Amoy el heartbeat es de 7 días).
- [ ] Pestaña «Estrés»: los presets cambian el resultado de bitcoin frente al monetario.
- [ ] Pestaña «Simulación»: la demo automática completa los 8 pasos; tras el paso 1, el HF aparece como 0,00 (IR-01, a explicar o corregir).
- [ ] Pestaña «On-chain»: muestra «Contratos aún no desplegados» mientras no haya despliegue en Amoy (REQ-WEB-010).
- [ ] `/arquitectura`: se ven los 3 SVG.
