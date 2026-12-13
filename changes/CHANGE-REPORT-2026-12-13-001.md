# Change Report — Alineación de requisitos tras AUDIT-v1.0

> **Report ID:** CHG-2026-12-13-001
> **Date:** 2026-12-13
> **Spec version:** v1.0.0 → v1.1.0 (`spec/CHANGELOG.md`)
> **REQUIREMENTS.md version:** sin versión → 1.1.0
> **Change Requests:** 8 (ADD: 3 · MODIFY: 5 · DEPRECATE: 0)
> **Documents modified:** 7 (`requirements/REQUIREMENTS.md`, `spec/contracts.md`, `spec/use-cases.md`, `spec/workflows.md`, `spec/domain.md`, `spec/adr/ADR-010.md`, `spec/CHANGELOG.md`)
> **Alignment audit:** ALIGNED
> **Breaking changes:** No (los 3 ADD están en estado *planned* y requieren código: CR-003 y CR-004)

## 1. Executive Summary

La auditoría AUDIT-v1.0 y su `--fix` corrigieron las especificaciones, y su análisis de impacto mostró 8 requisitos desalineados. Este cambio los alinea: 5 requisitos existentes se reformulan (retirada sin deuda con NAV inválido, condición exacta h\* = 0,9335 para la salud tras liquidar, infraestructura sin caducidad, cobertura de tests declarada como parcial y grifo con ventana de 24 h) y se añaden 3 requisitos de gobierno y operación para el piloto: tarifas desde su fecha efectiva, timelock de 48 h para cambios de parámetros y rescate del colateral de prestatarios sin KYC por el guardián.

Ningún cambio toca el código. Los requisitos nuevos quedan *planned* y se materializarán con las peticiones CR-003 (fecha efectiva y timelock), CR-004 (rescate) y CR-005 (identidades de infraestructura sin caducidad en `Deploy.s.sol`).

| # | CR | Type | REQ | ISO 14764 | Priority | Status |
|---|---|---|---|---|---|---|
| 1 | CR-006 | MODIFY | REQ-CREDIT-006 | Corrective P3 | Critical | Applied |
| 2 | CR-007 | MODIFY | REQ-LIQ-005 | Corrective P3 | High | Applied |
| 3 | CR-008 | MODIFY | REQ-KYC-005 | Preventive | High | Applied (código: CR-005) |
| 4 | CR-009 | MODIFY | REQ-NFR-SEC-002 | Corrective P3 | Critical | Applied |
| 5 | CR-010 | MODIFY | REQ-DEMO-001 | Corrective P3 | Medium | Applied |
| 6 | CR-011 | ADD | REQ-RISK-006 | Perfective | High | Applied · planned (CR-003) |
| 7 | CR-012 | ADD | REQ-RISK-007 | Preventive | High | Applied · planned (CR-003) |
| 8 | CR-013 | ADD | REQ-CREDIT-020 | Perfective | High | Applied · planned (CR-004) |

El antes y el después de cada cambio están en `changes/CHANGE-PLAN-CHG-2026-12-13-001.md` y en los *deltas* de `changes/applied/`.

## 5. Alignment Audit Results

| # | Check | Status | Detalle |
|---|---|---|---|
| AA-01 | REQ → Spec Forward | PASS | 8/8 REQ con 2-6 referencias en `spec/` |
| AA-02 | Spec → REQ Backward | PASS | UC-016, INV-011, ADR-010 y `contracts.md` §4.1/§7 citan sus REQ |
| AA-03 | Traceability Complete | PASS (con nota) | Los 3 ADD tienen Source + Implements (UC o contrato) + Guarantees (INV); «Verifies» = escenarios Gherkin del REQ, aún sin test automático |
| AA-04 | Cross-Refs Valid | PASS | 0 referencias rotas (incluida la desaparición de «(propuesto) REQ-CREDIT-020») |
| AA-05 | Glossary Compliance | PASS | Prestatario, Guardián, Obligaciones y Cuenta de comisiones según `domain.md` §0 |
| AA-06 | Contradiction Check | PASS | «365 días» solo se menciona como estado actual del código (CR-005) |
| AA-07 | EARS Compliance | PASS | 8/8 |
| AA-08 | Testability | PASS | Gherkin con valores concretos (8 %, 20 %, 47 h y 48 h, 3,5 % → 5,0 %) |

**Verdict: ALIGNED**

## 6. Clarification Decisions

| Q | CR | Pregunta | Respuesta |
|---|---|---|---|
| Q-001 | CR-013 | ¿Qué rol ejecuta el rescate? | `GUARDIAN_ROLE` (el usuario descartó crear un RESCUE_ROLE nuevo; mezcla guardia y operativa: anotado como riesgo) |
| Q-002 | CR-012 | Retardo del timelock | 48 horas |
| (previas) | CR-006, 007, 011-013 | Decisiones de `spec-auditor --fix` | Ver `audits/CORRECTIONS-PLAN-AUDIT-v1.0.md` |

## 7. Context for Planning & Implementation

### 7.1 Affected FASE Files
| FASE | Impacto |
|---|---|
| FASE-3 (pool) | Directo: CR-003 (devengo antes del cambio de tarifas y timelock) y CR-004 (función de rescate con `GUARDIAN_ROLE`) |
| FASE-4 (despliegue) | Directo: CR-005 (`expiresAt` máximo) y despliegue de un `TimelockController` con 48 h |
| FASE-2 (oráculo) | Ninguno (TASK-DEF-001 ya existe) |

### 7.5 Risk Assessment
| Riesgo | P | I | Mitigación |
|---|---|---|---|
| `GUARDIAN_ROLE` concentra pausa, oráculo y rescate de activos de clientes | M | M | Revisar en CR-002 (reparto de roles); registrar cada rescate con evento |
| El timelock de 48 h retrasa la reacción ante riesgo de mercado | M | M | La pausa (`GUARDIAN_ROLE`) no pasa por el timelock |
| Los REQ *planned* se confunden con funcionalidad de la demo | M | L | Estado explícito *planned* en REQUIREMENTS y CHANGELOG |

### 7.7 Pipeline Cascade Plan (modo **manual**)
| Paso | Skill | Alcance |
|---|---|---|
| 1 | `/sdd:spec-auditor --focused --scope=changes/CHANGE-REPORT-2026-12-13-001.md` | 7 documentos |
| 2 | `/sdd:test-planner` | escenarios de REQ-CREDIT-006/LIQ-005/RISK-006/007/CREDIT-020 + TG-01…15 |
| 3 | `/sdd:plan-architect` | FASE-3 y FASE-4 (CR-001…005) |
| 4 | `/sdd:task-generator` | tareas nuevas de FASE-3 y FASE-4 |
| 5 | `/sdd:task-implementer` | TASK-DEF-* y tareas nuevas |

## 8. Git Commits
```
b45ec2e docs(changes): plan de cambio CHG-2026-12-13-001 (8 CR)
1b10742 fix(specs): modify REQ-CREDIT-006 - NAV válido solo para retirar con obligaciones
3ad2c9a fix(specs): modify REQ-LIQ-005 - condición h* en lugar de «caída moderada»
97d341f fix(specs): modify REQ-KYC-005 - identidades de infraestructura sin caducidad
80f8863 fix(specs): modify REQ-NFR-SEC-002 - estado parcial de la cobertura de invariantes
b28a068 fix(specs): modify REQ-DEMO-001 - grifo con ventana deslizante de 24 h
79f181b feat(specs): add REQ-RISK-006 - tarifas solo desde su fecha efectiva
7edd8d3 feat(specs): add REQ-RISK-007 - timelock de 48 h para cambios de parámetros
819e7af feat(specs): add REQ-CREDIT-020 - rescate del colateral sin KYC por el guardián
cf6b74f docs(specs): REQUIREMENTS v1.1.0 — resumen, traza a código y CHANGELOG (CHG-2026-12-13-001)
```

## 9. Statistics
| Métrica | Valor |
|---|---|
| Change requests aplicados | 8/8 |
| Requisitos nuevos / modificados / deprecados | 3 / 5 / 0 |
| INV / ADR / RN nuevos | 0 / 0 / 0 (INV-011 y ADR-010 ya existían; ADR-010 actualizado) |
| Alignment checks | 8/8 PASS |
| Open items | 0 en spec; 3 CR de código (CR-003, CR-004, CR-005) |
