# Corrections Plan · AUDIT-v1.0

> Fecha: 2026-12-13 · Auditoría: `audits/AUDIT-v1.0.md` (25 hallazgos) · Modo: `spec-auditor --fix`
> Principio: corregir es integrar respuestas verificadas, no inventar. Los hallazgos sin respuesta de negocio pasan a **deferred** con su pregunta abierta.
> Este plan **no modifica `requirements/`**: los impactos hacia arriba se delegan a `req-change` (fase 4).

## Resumen

| Severidad | Total | Resolver | Deferred |
|---|---|---|---|
| Alto | 7 | 7 | 0 |
| Medio | 15 | 10 | 5 (AMB-002, AMB-003, AMB-005, SIL-003, EVO-001) |
| Bajo | 3 | 2 | 1 (IMP-002) |
| **Total** | **25** | **19** | **6** |

Orden de ejecución: Alto → Medio → Bajo; dentro de cada severidad, CON primero, después SIL y luego el resto.

## Respuestas recibidas (2026-12-13)

| Pregunta | Respuesta del usuario |
|---|---|
| CON-001 | Sin obligaciones se permite retirar colateral con NAV caducado o suspendido |
| AMB-001 | Acotar INV-004 con una fórmula derivada de los parámetros |
| IMP-001 / SIL-004 | Los cambios de parámetros aplican solo desde la fecha efectiva, con preaviso vía timelock |
| SIL-001 / SIL-002 | Rescate del colateral por un rol autorizado (cliente sin KYC y sin deuda); identidades de infraestructura sin caducidad |

---

## Altos

### CON-001 · Retirada de colateral con NAV inválido · SPEC CHANGE
- **Respuesta:** sí, sin obligaciones.
- **Solución recomendada (aplicar):**
  - `spec/domain.md` INV-003. Antes: «No se presta ni se retira colateral con un NAV caducado o con el oráculo suspendido». Después: «No se presta, ni se retira colateral **mientras la posición tenga obligaciones**, con un NAV caducado o con el oráculo suspendido. Sin obligaciones, la retirada no depende del oráculo».
  - `spec/use-cases.md` UC-007 A1. Antes: «NAV caducado o suspendido → revierte». Después: «Con obligaciones > 0 y NAV caducado o suspendido → revierte; sin obligaciones, la retirada procede».
  - `spec/workflows.md` WF-003. Antes: «`borrow`, `withdraw` y `liquidate` revierten». Después: «`borrow`, `withdraw` con obligaciones y `liquidate` revierten».
- **Alternativa:** mantener INV-003 absoluto y abrir un defecto de código (descartada por el usuario).
- **Upstream:** MODIFY REQ-CREDIT-006.

### CON-002 · `resume()` · SPEC CHANGE
- **Respuesta:** ya decidida en reconcile DIV-004 (la spec gana).
- **Recomendada:**
  - `spec/contracts.md` §3, fila `resume()`. Antes: «`suspended = false` y `updatedAt = now`». Después: «`suspended = false` (**especificado:** no altera `updatedAt`, REQ-ORACLE-005). ⚠ La implementación actual también pone `updatedAt = now`: defecto TASK-DEF-001 / REQ-ORACLE-010».
  - `spec/workflows.md` WF-003. Antes: «Válido (y `updatedAt = now`, IR-06)». Después: «Válido si `now ≤ updatedAt + heartbeat`; si no, sigue Caducado hasta un nuevo `updateNAV` (⚠ la implementación actual revalida: TASK-DEF-001)».
- **Alternativa:** describir solo el comportamiento real (contradice el requisito; descartada).
- **Upstream:** NONE.

### CON-003 · Resultado de la liquidación · SPEC CHANGE
- **Depende de:** AMB-001.
- **Recomendada:**
  - `spec/use-cases.md` UC-008. Antes: «Postcondición: HF ≥ 1 (INV-004)». Después: «Postcondición: si el HF previo es ≥ 0,9335, HF ≥ 1 (INV-004); si no, la posición sigue liquidable (liquidaciones sucesivas) o termina en deuda incobrable (A3)».
  - `spec/nfr.md` REQ-NFR-LIQ-001. Antes: «… y la posición vuelve a estar sana». Después: «… y la posición vuelve a estar sana si el HF previo es ≥ 0,9335 (caída ≤ 12,1 % desde LTV 80 %); si no, se liquida en llamadas sucesivas».
- **Alternativa:** eliminar la postcondición (pierde información verificable).
- **Upstream:** NONE (el texto de REQ-NFR-LIQ-001 no promete salud).

### AMB-001 · Umbral de INV-004 · NEW INVARIANT (reformulación)
- **Respuesta:** fórmula desde los parámetros.
- **Recomendada:** `spec/domain.md` INV-004. Después: «Una posición con HF ≥ 1 no se puede liquidar. Si se liquida una posición con HF_pre ≥ h\*, donde **h\* = (1 − closeFactor) + liquidationThreshold · closeFactor · (1 + liquidationBonus)** (= 0,9335 con los parámetros del piloto, lo que equivale a una caída del NAV ≤ 12,1 % desde LTV 80 %), entonces HF_post ≥ 1. Si HF_pre < h\*, una sola liquidación no restaura la salud». Incluye la derivación.
- **Alternativa:** quitar la garantía (descartada).
- **Upstream:** MODIFY REQ-LIQ-005 («moderate» → condición HF_pre ≥ h\*).

### IMP-001 · Cambio de tarifas retroactivo · NEW INVARIANT + ADR
- **Respuesta:** solo desde la fecha efectiva, con timelock.
- **Recomendada:** nuevo **INV-011** en `spec/domain.md` («el devengo de cada intervalo usa los parámetros vigentes en ese intervalo»); nota en `spec/contracts.md` §4.1 `setFeeParams`/`setRiskParams` («⚠ la implementación actual no devenga las posiciones antes del cambio → CR-003»); nuevo **ADR-010** «Cambios de parámetros: fecha efectiva y timelock».
- **Alternativa:** aceptar la retroactividad y documentarla en un ADR (descartada).
- **Upstream:** ADD REQ-RISK-006 (fecha efectiva de tarifas).

### SIL-001 · Colateral bloqueado por KYC · SPEC CHANGE
- **Respuesta:** rescate por un rol autorizado si no hay deuda.
- **Recomendada:** nuevo **UC-016** «Rescate de colateral de un prestatario sin KYC» (precondición: `!isVerified ∧ obligaciones = 0`; un rol autorizado entrega el colateral a una dirección verificada designada por el agente; la posición y `totalCollateral` se actualizan, INV-007). Con obligaciones > 0, solo `repay` o `liquidate`. WF-002: la salida de «Bloqueada» es rescate, renovación de KYC o liquidación. **Nota:** `forcedTransfer` del token desde el pool **no** sirve, porque descuadraría INV-007; el mecanismo se deja a **CR-004**.
- **Alternativa:** exigir siempre la renovación del KYC.
- **Upstream:** ADD REQ-CREDIT-020.

### SIL-002 · Caducidad de las identidades de infraestructura · SPEC CHANGE
- **Respuesta:** la infraestructura no caduca.
- **Recomendada:** `spec/domain.md` ENT-001: «Las identidades de infraestructura (investorType 9: pool, administrador, `treasury`) se registran con `expiresAt = 2^64 − 1` (sin caducidad). ⚠ `Deploy.s.sol` usa 365 días → CR-005».
- **Alternativa:** renovación con alerta a 30 días.
- **Upstream:** MODIFY REQ-KYC-005.

## Medios

| ID | Tipo | Respuesta | Solución recomendada (aplicar) | Alternativa | Upstream |
|---|---|---|---|---|---|
| CON-004 | SPEC CHANGE | Derivable (TEST-PLAN) | `spec/nfr.md` SEC-002: estado «parcial: INV-003, INV-004 (caídas profundas) e INV-006 pendientes de TG-01/02/05» | Redefinir el criterio de verificación | MODIFY REQ-NFR-SEC-002 (estado) |
| SIL-004 | SPEC CHANGE | = respuesta de IMP-001 | ADR-010 cubre también `setRiskParams`: preaviso con timelock, sin efecto sobre posiciones hasta la fecha efectiva | Cambios inmediatos documentados | ADD REQ-RISK-007 |
| SEM-001 | SEMANTIC | Derivable | Glosario: «Prestatario» (tesorería de empresa), «Tesorería del banco» (LENDER/LIQUIDATOR) y «`treasury`» (cuenta de cobro de comisiones). Sustituir en UC-003…008 y WF-001 | Prefijar siempre «tesorería de empresa» o «del banco» | NONE |
| SEM-002 | SEMANTIC | Derivable (código + WF-002) | Tabla canónica de estados en ENT-005 con su condición formal: SinKYC, Verificada, ConLinea, Colateralizada, Endeudada, Liquidable, Bloqueada, Incobrable; «EnRiesgo» = indicador de UI, no estado | Mantener WF-002 como única fuente | NONE |
| INC-001 | SPEC CHANGE | Derivable | Nueva sección §0 «Glosario» en `spec/domain.md` | Fichero `spec/glossary.md` | NONE |
| INC-002 | SPEC CHANGE | Derivable | Enlazar los 14 REQ en UC, contratos o NFR; sustituir los comodines «REQ-X-\*» por identificadores explícitos | Marcar los REQ como solo de código | NONE |
| INC-003 | SPEC CHANGE | Derivable (REQ-WEB-008…011, contratos) | Completar UC-012…015 (precondiciones, alternativos, postcondiciones); UC-015 con un flujo por actor | Dividir UC-015 en 5 UC | NONE |
| INV-W01 | NEW INVARIANT | Derivable | INV-005 con precondiciones: un único periodo de devengo, NAV = 1,00 constante, parámetros de REQ-RISK-004 | Formularlo como cota mínima | NONE |
| INV-W02 | NEW INVARIANT | Derivable (código) | **INV-012**: `totalDebt = Σ position.debt` (incluye deuda incobrable) | Sin invariante | NONE |
| INV-W03 | NEW INVARIANT | Derivable | INV-002 generalizado: tras `borrow` o `withdrawCollateral` iniciados por el cliente, obligaciones ≤ valor × LTV; el devengo puede superarlo hasta el umbral | Nuevo INV separado | NONE |
| AMB-002 | — | **[NO ANSWER]** | Deferred: anotar «valor pendiente» en REQ-NFR-AVL-001 de `nfr.md` | p95 ≤ X min con N confirmaciones (requiere dato) | — |
| AMB-003 | — | **[NO ANSWER]** | Deferred: anotar «SLA pendiente» en UC-010 | Tiempo máximo y escalado (requiere dato) | — |
| AMB-005 | — | **[NO ANSWER]** | Deferred: marcar los supuestos de UC-014 como hipótesis sin fuente | Citar las fuentes en la UI | — |
| SIL-003 | — | **[NO ANSWER]** | Deferred: anotar en WF-002 «Incobrable: tratamiento pendiente» | Definir write-off | — |
| EVO-001 | ADR REQUIRED | **[NO ANSWER]** | **ADR-011** con estado *Propuesta* (fuente de verdad: la cadena); deferred hasta decidir | Configuración única generada por `update-abi.sh` | — |

## Bajos

| ID | Tipo | Respuesta | Solución | Alternativa | Upstream |
|---|---|---|---|---|---|
| AMB-004 | — | Derivable (2 de 3 documentos usan 24 h deslizantes; regla de minoría) | Sin cambios en `spec/`; el documento divergente es REQ-DEMO-001 | — | MODIFY REQ-DEMO-001 |
| ADR-G01 | ADR REQUIRED | Decidida en reconcile DIV-006 | **ADR-012** «Pausa del token por el agente de transferencias» (Aceptada) | Dar `GUARDIAN_ROLE` al token | NONE |
| IMP-002 | — | **[NO ANSWER]** | Deferred: el comportamiento ya está descrito en `contracts.md` §4.1 | Bonus solo sobre la deuda | — |

## Peticiones de cambio de código derivadas

| CR | Origen | Descripción |
|---|---|---|
| CR-003 | IMP-001, SIL-004 | Devengar todas las posiciones (o un índice acumulado) antes de cambiar `FeeParams`; timelock para `set*Params` |
| CR-004 | SIL-001 | Función del pool para liberar el colateral de un prestatario sin KYC y sin obligaciones hacia una dirección verificada |
| CR-005 | SIL-002 | `Deploy.s.sol`: identidades de infraestructura con `expiresAt = type(uint64).max` |
