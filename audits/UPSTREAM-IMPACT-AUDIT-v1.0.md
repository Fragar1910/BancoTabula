# Upstream Impact Analysis · AUDIT-v1.0

> Fecha: 2026-12-13. El spec-auditor **no modifica `requirements/`**: estos cambios se delegan a `/sdd:req-change`.
> Los documentos de `spec/` ya están corregidos; solo falta alinear los requisitos.

| # | Finding ID | Corrección | Impact | REQ afectado | CR Type | Descripción |
|---|---|---|---|---|---|---|
| 1 | CON-001 | INV-003: retirada sin obligaciones no depende del oráculo | MODIFY | REQ-CREDIT-006 | Statement update | «SHALL reject borrow and withdrawCollateral» → solo `withdrawCollateral` con obligaciones > 0 |
| 2 | AMB-001 | INV-004 con h\* | MODIFY | REQ-LIQ-005 | Statement update | Sustituir «moderate» por la condición HF_pre ≥ h\* = (1−c) + t·c·(1+b) |
| 3 | SIL-002 | Infraestructura sin caducidad | MODIFY | REQ-KYC-005 | Statement update | 365 días → `expiresAt = 2^64 − 1` (más CR-005 de código) |
| 4 | CON-004 | Cobertura parcial | MODIFY | REQ-NFR-SEC-002 | Status update | active → partial hasta TG-01, TG-02 y TG-05 |
| 5 | AMB-004 | Grifo con ventana deslizante | MODIFY | REQ-DEMO-001 | Statement update | «per day» → «per 24 h since the caller's previous claim» |
| 6 | IMP-001 | INV-011 / ADR-010 | ADD | (nuevo) REQ-RISK-006 | New requirement | WHEN FeeParams change THE pool SHALL accrue every position at the old rates up to the effective date |
| 7 | SIL-004 | ADR-010 | ADD | (nuevo) REQ-RISK-007 | New requirement | Cambios de RiskParams y FeeParams con preaviso por timelock antes de la fecha efectiva |
| 8 | SIL-001 | UC-016 | ADD | (nuevo) REQ-CREDIT-020 | New requirement | Rescate del colateral de un prestatario sin KYC y sin obligaciones hacia una dirección verificada designada |
| 9-19 | CON-002, CON-003, SEM-001, SEM-002, INC-001…003, INV-W01…W03, ADR-G01 | — | NONE | — | — | Alineación de spec con requisitos ya existentes, terminología o formato |

**Totales:** 5 MODIFY · 3 ADD · 11 NONE (más 6 deferred sin impacto hasta que se decidan).

CR de código asociadas: CR-003 (fecha efectiva y timelock), CR-004 (rescate), CR-005 (infraestructura sin caducidad), además de CR-001 y CR-002 (reconcile).
