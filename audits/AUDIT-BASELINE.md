# Audit Baseline
> Last updated: 2026-12-13 (AUDIT-v1.0, `spec-auditor --fix`)

## Accepted Findings
| ID | Descripción corta | Razón de aceptación | Audit origen |
|----|-------------------|---------------------|--------------|
| — | — | — | — |

## Deferred Findings
| ID | Descripción corta | Razón de defer | Audit origen | Re-evaluar en |
|----|-------------------|----------------|--------------|---------------|
| AMB-002 | «En minutos» sin métrica (REQ-NFR-AVL-001) | Falta dato de negocio: p95 y confirmaciones | AUDIT-v1.0 | Antes del piloto |
| AMB-003 | SLA del guardián tras el cortacircuitos | Falta decisión DORA (tiempo máximo y escalado) | AUDIT-v1.0 | Antes del piloto |
| AMB-005 | Supuestos de la comparativa de estrés sin fuente | Falta fuente (parámetros de BTC, factor 1/50, preset de dic. 2026); marcados como hipótesis en UC-014 | AUDIT-v1.0 | 2026-12-15 (presentación) |
| SIL-003 | Tratamiento de la deuda incobrable | Falta política de write-off y de devengo | AUDIT-v1.0 | Antes del piloto |
| EVO-001 | Fuente de verdad de los parámetros de la web | ADR-011 en estado Propuesta | AUDIT-v1.0 | Con TASK-DEF-003 |
| IMP-002 | Base del bonus de liquidación (total pagado frente a solo deuda) | Falta decisión de negocio | AUDIT-v1.0 | Antes del piloto |

## Resolved Findings (últimas 2 versiones)
| ID | Descripción corta | Resuelto en | Audit origen |
|----|-------------------|-------------|--------------|
| CON-001 | Retirada sin obligaciones con NAV inválido | INV-003, UC-007, WF-003 | AUDIT-v1.0 |
| CON-002 | `resume()` especificado de dos formas | contracts §3, WF-003 | AUDIT-v1.0 |
| CON-003 | Postcondición de la liquidación | UC-008, nfr LIQ-001 | AUDIT-v1.0 |
| CON-004 | Cobertura declarada de los INV | nfr SEC-002 (parcial) | AUDIT-v1.0 |
| AMB-001 | «Caída moderada» en INV-004 | INV-004 con h\* = 0,9335 y su derivación | AUDIT-v1.0 |
| AMB-004 | Grifo «por día» frente a 24 h | sin cambio en spec (regla de minoría); upstream REQ-DEMO-001 | AUDIT-v1.0 |
| IMP-001 | Tarifas retroactivas | INV-011, ADR-010, contracts §4.1 | AUDIT-v1.0 |
| SIL-001 | Colateral bloqueado sin KYC | UC-016, WF-002 | AUDIT-v1.0 |
| SIL-002 | Caducidad de las identidades de infraestructura | ENT-001 | AUDIT-v1.0 |
| SIL-004 | Cambio de RiskParams con posiciones abiertas | ADR-010, contracts §4.1 | AUDIT-v1.0 |
| SEM-001 | «Tesorería» con tres significados | glosario, UC-003…008, WF-001, roles | AUDIT-v1.0 |
| SEM-002 | Estados no canónicos | ENT-005 (8 estados), WF-002 | AUDIT-v1.0 |
| INC-001 | Sin glosario | domain.md §0 (21 términos) | AUDIT-v1.0 |
| INC-002 | 14 REQ sin traza | UC-001/005/012/013, contracts §3/§4.2/§7, nfr | AUDIT-v1.0 |
| INC-003 | UC-012…015 incompletos | use-cases.md | AUDIT-v1.0 |
| INV-W01 | Precondiciones de INV-005 | domain.md | AUDIT-v1.0 |
| INV-W02 | Contabilidad de totalDebt | INV-012 | AUDIT-v1.0 |
| INV-W03 | INV-002 solo tras borrow | INV-002 generalizado | AUDIT-v1.0 |
| ADR-G01 | Pausa del token sin ADR | ADR-012 | AUDIT-v1.0 |
