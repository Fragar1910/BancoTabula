# Import Report

> Generated: 2026-12-13
> Project: Banco Tabula · Crédito 24/7 con fondo monetario tokenizado
> Mode: `--format=markdown`, target both (requirements + specs)

---

## 1. Source Files

| File | Format | Size | Items Found |
|------|--------|------|-------------|
| `specs/SPEC.md` (v0.1, 05/12/2026) | markdown | 130 líneas | 9 secciones, 6 tablas, 7 fórmulas, 6 invariantes, 6 pasos de despliegue |
| `specs/diagramas/flujo-credito.mmd` | mermaid (sequence) | 33 líneas | 15 mensajes, 2 ramas |
| `specs/diagramas/estados-posicion.mmd` | mermaid (state) | 14 líneas | 8 estados, 13 transiciones |
| `specs/diagramas/arquitectura.mmd` | mermaid (flowchart) | 40 líneas | 15 nodos, 3 capas |

**Total source items:** 101 (incluye el contexto y los ítems omitidos)

---

## 2. Import Statistics

| Metric | Count | Percentage |
|--------|-------|-----------|
| Items parsed | 101 | 100 % |
| Items mapped to SDD | 98 | 97 % |
| Items skipped | 3 | 3 % |
| Parse errors | 0 | 0 % |
| Duplicates detected | 0 | — (no había artefactos previos) |
| EARS conversions successful | 59 / 59 | 100 % (48 funcionales + 11 NFR) |
| EARS conversions failed (UNCONVERTED) | 0 | 0 % |

---

## 3. Artifact Generation Summary

### Requirements Generated (`requirements/REQUIREMENTS.md`)

| Group | Count | Source | EARS Converted |
|-------|-------|--------|---------------|
| REQ-KYC | 3 | §5 tabla, §5.2, §8, estados | 3/3 |
| REQ-TOKEN | 6 | §3, §5 tabla, §8 | 6/6 |
| REQ-ORACLE | 6 | §4, §5 tabla, §8, flujo | 6/6 |
| REQ-CREDIT | 10 | §1, §4, §5.1, §5.2, flujo | 10/10 |
| REQ-FEE | 4 | §4, §5.1 | 4/4 |
| REQ-LIQ | 5 | §4, §5.1, §5.2 | 5/5 |
| REQ-RISK | 4 | §4 y límites | 4/4 |
| REQ-OPS | 2 | §5.2, §5.3, §8 | 2/2 |
| REQ-DEMO | 2 | §3, §5 tabla | 2/2 |
| REQ-WEB | 6 | §1, §6, §9 | 6/6 |
| REQ-NFR | 11 | §1, §2, §5.3, §8, §9 | 11/11 |
| REQ-RM (roadmap, planned) | 7 | §3 «Fuera de alcance», §2 | n/a |

**Total requirements:** 66 (48 funcionales, 11 NFR y 7 de roadmap), más 9 actores.

### Specifications Generated

| Document | Items Added | Source |
|----------|------------|--------|
| `spec/domain.md` | 8 entidades, 7 fórmulas, 6 invariantes (INV-001…006), 7 roles | §4, §5, §5.1-5.3 |
| `spec/use-cases.md` | 13 casos de uso (UC-001…013) | flujo-credito.mmd, §5-6 |
| `spec/workflows.md` | 2 workflows (WF-001 secuencia, WF-002 máquina de estados) | flujo-credito.mmd, estados-posicion.mmd |
| `spec/nfr.md` | 11 escenarios de calidad y la matriz riesgo → control | §8, §9 |
| `spec/contracts.md` | **no generado**: SPEC.md no detalla firmas, eventos ni errores | lo cubrirá `reverse-engineer` |

---

## 4. Mapping Details

### Sample Mappings

| # | Original (Source) | SDD Artifact | Conversion |
|---|-------------------|-------------|-----------|
| 1 | «LTV máximo 80 % (`RiskParams.ltvBps`)» L38 | REQ-CREDIT-004: WHEN a verified borrower calls `borrow` THE pool SHALL reject … IF debt + feesOwed … exceed value × ltvBps | auto |
| 2 | «Devolución: primero comisiones, después deuda» L71 | REQ-CREDIT-007: WHEN `repay` is called THE pool SHALL apply … first to feesOwed … then to debt | auto |
| 3 | «salto > 0,5 % suspende el oráculo» L47 | REQ-ORACLE-003: IF a new NAV deviates … > maxDeviationBps THEN … suspended | auto |
| 4 | «`getNAV()` revierte si está caducado» L58 | REQ-ORACLE-002 / REQ-ORACLE-004 | auto (dividido en 2) |
| 5 | «La pausa bloquea préstamos y retiradas, pero no devoluciones» L80 | INV-006 + REQ-OPS-001 | auto |
| 6 | «Límites en código: LTV < umbral < 100 % …» L49 | REQ-RISK-002 (riesgo) + REQ-RISK-003 (tarifas) | auto (dividido en 2) |
| 7 | «`forcedTransfer` para ejecutar fuera de cadena si el juez lo ordena» L121 | REQ-TOKEN-004 | auto, con nota de laguna |
| 8 | «Lee `positionOf`, saldos y NAV cada 8 s» L101 | REQ-WEB-004: WHILE the on-chain tab is open THE web SHALL read … every 8 s | auto |
| 9 | «En producción … custodia MPC/HSM … timelock» L94 | REQ-NFR-SEC-004 y REQ-NFR-SEC-005 (planned) | auto |
| 10 | «ONCHAINID y ModularCompliance de T-REX» L26 | REQ-RM-001 (planned) | tabla |

### Priority Distribution (59 activos: funcionales + NFR)

| Priority | Count | Percentage |
|----------|-------|-----------|
| CRITICAL | 24 | 41 % |
| HIGH | 28 | 47 % |
| MEDIUM | 7 | 12 % |
| LOW | 0 | 0 % |

El 41 % de Critical es alto, pero está justificado: es un producto de crédito con colateral, donde LTV, oráculo y KYC son controles regulatorios y de solvencia. `spec-auditor` debe revisar esta distribución.

---

## 5. Skipped Items

| Item | Reason |
|---|---|
| §1 Objetivo y §2 Hipótesis de negocio | No son requisitos; se conservan como contexto en REQUIREMENTS.md §0 (§2 L17 alimenta REQ-RM-005 y §2 L19 alimenta REQ-NFR-CMP-003) |
| §7 comando `npx @mermaid-js/mermaid-cli …` | Instrucción de herramienta, no es requisito |
| Columna «Origen en GridForge (Anchor)» de §5 | Procedencia histórica; queda para las ADR de `plan-architect` |

Secretos: ninguno. SPEC.md solo nombra variables de entorno; no contiene valores.

---

## 6. Items Needing Manual Review (lagunas: input para `reverse-engineer` / `spec-auditor`)

| # | Artefacto | Laguna en SPEC.md |
|---|---|---|
| G-01 | REQ-CREDIT-008, UC-007 | ¿La retirada de colateral debe mantener el LTV ≤ 80 %? |
| G-02 | REQ-OPS-001, UC-003 | ¿La pausa bloquea `depositCollateral`? INV-006 solo menciona préstamos y retiradas |
| G-03 | REQ-TOKEN-004 | ¿`forcedTransfer` ignora la congelación o la pausa? |
| G-04 | UC-011 | ¿Qué rol pausa el token? §5.3 no asigna `GUARDIAN_ROLE` a MMFShareToken |
| G-05 | REQ-DEMO-002 | ¿Qué concede `DemoOnboarding` (identidad, línea, BTMF, importes)? |
| G-06 | UC-004 A5 | Comportamiento con liquidez insuficiente en el pool |
| G-07 | UC-008 A3 | Deuda incobrable cuando el colateral se agota |
| G-08 | WF-002 | Posición abierta con KYC caducado o dado de baja |
| G-09 | UC-006 | ¿Puede devolver un tercero en nombre del prestatario? |
| G-10 | REQ-FEE-001/002 | Redondeo y momento exacto del devengo (por operación o continuo) |
| G-11 | REQ-WEB-002 | La simulación duplica las fórmulas: riesgo de deriva entre `simulator.ts` y el contrato |
| G-12 | — | No hay contrato de interfaz (firmas, eventos, errores): falta `spec/contracts.md` |

---

## 7. Quality Assessment

```
Import Quality Report:
  Items imported: 98/101
  EARS conversion rate: 100 %
  Traceability ready: 100 % de REQ con origen (línea SPEC.md); 13/13 UC enlazan REQ; 6/6 INV enlazan REQ
  Quality issues: 12 lagunas (G-01…G-12)
  Manual review needed: 12 items
```

- IDs únicos: sí (REQ-*, INV-001…006, UC-001…013, WF-001…002, ENT-001…008, F-01…07).
- Cadena REQ → UC → WF: completa. La cadena → tests se cerrará en `test-planner`; → código, en `reverse-engineer`/`reconcile`.

---

## 8. Pipeline State Impact

| Stage | Before | After |
|---|---|---|
| requirements-engineer | pending | **done** (importado) |
| specifications-engineer | pending | **done (parcial)**: falta `spec/contracts.md` (G-12) |
| spec-auditor … task-implementer | pending | pending (ya se pueden ejecutar) |

**Siguiente paso recomendado (onboarding, paso 3):** `/sdd:reverse-engineer`, con los tests como fuente principal para `web3/`, para cerrar G-01…G-12 y generar `spec/contracts.md`.
