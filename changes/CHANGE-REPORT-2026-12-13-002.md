# Change Report — Feedback de implementación (tareas de defecto)

> **Report ID:** CHG-2026-12-13-002
> **Date:** 2026-12-13
> **Source:** `feedback/IMPL-FEEDBACK-FASE-DEFECTS.md` (IF-DEF-001…003, todas WARNING)
> **Spec version:** v1.1.0 → v1.2.0
> **REQUIREMENTS.md version:** 1.1.0 → 1.2.0
> **Change Requests:** 2 aplicados (MODIFY: 1 · DEPRECATE: 1) + 1 feedback resuelto sin cambio de requisito
> **Documents modified:** 5 (`requirements/REQUIREMENTS.md`, `spec/contracts.md`, `spec/workflows.md`, `spec/nfr.md`, `spec/CHANGELOG.md`)
> **Alignment audit:** ALIGNED (AA-01…AA-10)
> **Breaking changes:** No

## 1. Executive Summary

Primer ciclo completo de vuelta del código a la spec. Al implementar las tareas de defecto, `task-implementer` detectó que la especificación seguía describiendo como «defecto actual» el comportamiento de `resume()` que acababa de corregir, y que la spec fijaba un número de tests («28») que ya no era cierto. Este cambio deja la spec alineada con el código corregido: REQ-ORACLE-010 se depreca (describía el defecto) y REQ-NFR-SEC-002 pasa a medirse por invariantes. El tercer aviso, de presentación en la UI, se resuelve sin tocar requisitos: se propone una tarea.

| # | CR | Feedback | Type | REQ | ISO 14764 | Status | Commit |
|---|---|---|---|---|---|---|---|
| 1 | CR-014 | IF-DEF-001 | DEPRECATE | REQ-ORACLE-010 | Preventive | Applied | `4410b57` |
| 2 | CR-015 | IF-DEF-002 | MODIFY | REQ-NFR-SEC-002 | Corrective P3 | Applied | `81b9a51` |
| 3 | — | IF-DEF-003 | (sin cambio de requisito) | REQ-ORACLE-006 | — | Resolved → TASK-DEF-006 propuesta | — |

## 2. Changes Applied

### 2.2 Requirements Modified
**REQ-NFR-SEC-002.** Antes: «…cover the invariants INV-001…006, including a fuzz test of ≥ 256 runs for INV-002.» con verificación «28 tests en verde (28/28)». Después: «…; compliance is measured per invariant, not by test count.» con verificación «última ejecución 31/31». Estado: sigue *partial* (CR-009).

### 2.3 Requirements Deprecated
**REQ-ORACLE-010** [DEPRECATED]. Enunciado anterior: «WHEN `resume()` is called THE NAVOracle SHALL reset `updatedAt` to now…». Motivo: describía un defecto corregido por TASK-DEF-001 (`c6bef76`, `test_ResumeDoesNotRefreshStaleNAV`). Migración: ninguna. Se ha movido a REQUIREMENTS §15 y se ha quitado de `contracts.md` §3 y de WF-003.

## 5. Alignment Audit Results

| # | Check | Status | Detalle |
|---|---|---|---|
| AA-01 | REQ → Spec | PASS | REQ-NFR-SEC-002 → `nfr.md`; REQ-ORACLE-005 → `contracts.md` §3, WF-003 |
| AA-02 | Spec → REQ | PASS | Las filas modificadas citan REQ-ORACLE-005 y REQ-NFR-SEC-002 |
| AA-03 | Traceability | PASS | Sin cambios de cadena salvo la retirada de REQ-ORACLE-010 |
| AA-04 | Cross-refs | PASS | 0 referencias rotas |
| AA-05 | Glossary | PASS | — |
| AA-06 | Contradictions | PASS | Sin restos de «28 tests» ni de «⚠ la implementación actual revalida» |
| AA-07 | EARS | PASS | REQ-NFR-SEC-002 sigue en formato EARS |
| AA-08 | Testability | PASS | Verificación por invariante (TEST-PLAN §2) |
| AA-09 | No orphan refs | PASS | REQ-ORACLE-010 solo aparece en §13 (tachado), §15 y notas históricas |
| AA-10 | Dependent REQs | PASS | REQ-ORACLE-005 actualizado (nota «Resuelto») |

**Verdict: ALIGNED**

## 6. Clarification Decisions
| Q | Pregunta | Respuesta |
|---|---|---|
| Q-001 | IF-DEF-003: ¿cambiar el requisito o la presentación? | Sin cambio de REQ; nueva tarea UI |
| Q-002 | ¿Aplicar CR-014 y CR-015? | Sí, en batch |

## 7. Context for Planning & Implementation

### 7.3 Tarea propuesta (para `task-generator`; req-change no escribe en `task/`)
**TASK-DEF-006** · Prioridad Low · Refs: REQ-ORACLE-006, IF-DEF-003
- Tarjeta «Oráculo NAV»: valor `24 h · 0,5 %` y descripción `7 días en la demo de Amoy · caducidad y cortacircuitos`, ambos desde `PILOT`.
- `Given la landing en / Then el valor de la tarjeta ocupa una línea como el resto And la descripción menciona 7 días en Amoy`.

### 7.7 Pipeline Cascade (manual)
| Paso | Comando |
|---|---|
| 1 | `/sdd:spec-auditor --focused --scope=changes/CHANGE-REPORT-2026-12-13-002.md` |
| 2 | `/sdd:task-generator` (añadir TASK-DEF-006; regenerar tras `plan-architect`) |
| 3 | `/sdd:task-implementer --task TASK-DEF-006` |

## 9. Statistics
| Métrica | Valor |
|---|---|
| Feedback procesado | 3/3 (RESOLVED) |
| Requisitos modificados / deprecados / nuevos | 1 / 1 / 0 |
| Requisitos funcionales activos | 90 (antes 91) |
| Alignment checks | 10/10 PASS |
| Commits | 3 |
