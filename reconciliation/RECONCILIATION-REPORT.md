# Reconciliation Report

> Generated: 2026-12-13
> Project: Banco Tabula · Crédito 24/7 con fondo monetario tokenizado
> Mode: **default** (aplicado el 2026-12-13). Las fases 1-5 reutilizan la clasificación del `--dry-run` del mismo día (commit `cf21930`); el código no ha cambiado desde `cdc113c`.
> Decisiones del usuario: **resoluciones automáticas aceptadas** y **todas las recomendaciones aceptadas en bloque**.
> Baseline: commit `72d6397` · Spec: `requirements/REQUIREMENTS.md`, `spec/**`, y como fuente secundaria `specs/SPEC.md` y `specs/diagramas/*.mmd` · Code: `web3/src`, `web3/script`, `web/src` · Tests: `forge test` 28/28 pasan (2026-12-13)
> Clasificación: algoritmo y pesos de señales de `divergence-classification.md`. Todo el código procede de un único commit reciente (`cdc113c`, < 30 días), así que la señal de historial git no discrimina.

---

## 1. Executive Summary

| Metric | Value |
|--------|-------|
| Total divergences found | **51** |
| Auto-resolved | 38 (36 NEW_FUNCTIONALITY + 2 REFACTORING) |
| User-decided | 13 (A: 6 · B: 4 · C: 2 · D: 1) |
| Deferred | 1 (DIV-013) |
| Defects flagged | 4 tareas de defecto (TASK-DEF-001…004) + 1 de documentación (TASK-DEF-005) + 2 peticiones de cambio (CR-001, CR-002) |

### By Type

| Type | Count | Resolución propuesta |
|------|-------|-----------|
| NEW_FUNCTIONALITY | 36 | Promover los REQ `[INFERRED]` / `[IMPLICIT-RULE]` a `[RECONCILED]` (ya redactados por reverse-engineer) |
| REMOVED_FEATURE | 0 | — (el roadmap está `planned` y no cuenta como divergencia) |
| BEHAVIORAL_CHANGE | 5 | Recomendación: 4 × código gana (A) y 1 × ambos (C) |
| REFACTORING | 2 | Actualizar referencias de nombre y documentación |
| BUG_OR_DEFECT | 5 | Recomendación: 3 × corregir código (B) y 2 × ambos (C) |
| AMBIGUOUS | 3 | 2 × reformular el requisito y 1 × diferir (despliegue) |

### Health Impact

| Metric | Before | After | Delta |
|--------|--------|-------|-------|
| Alineación spec-código (REQ importados con comportamiento confirmado) | 47/59 (80 %) | 57/59 (97 %) | +17 pp |
| Requisitos con código | 87/88 funcionales | 87/88 | 0 (REQ-WEB-006 pendiente de despliegue) |
| Código con requisito | 100 % (tras reverse-engineer) | 100 % | 0 |
| REQ `[INFERRED]` sin validar (40 funcionales + 2 NFR) | 42 | 6 | −36 |

---

## 2. Auto-Resolvable Divergences (propuestas, no aplicadas)

### 2.1 New Functionality → promover a `[RECONCILED]`

Comportamiento presente en el código y ausente en SPEC.md, ya redactado como requisito `[INFERRED]` / `[IMPLICIT-RULE]` en `REQUIREMENTS.md` §13. Confianza **HIGH** si un test lo ejerce y **MEDIUM** si solo es código activo.

| # | Requisitos | Code Location | Tests | Confidence |
|---|---|---|---|---|
| 1 | REQ-TOKEN-007 (`forcedTransfer` ignora la congelación) | `MMFShareToken.sol:67-74` | `test_ForcedTransferIgnoresFreeze` | HIGH |
| 2 | REQ-CREDIT-011 (la retirada mantiene el LTV) | `CollateralLendingPool.sol:236-240` | `test_WithdrawKeepsLTV` | HIGH |
| 3 | REQ-CREDIT-016 (`positionOf` con devengo) | `CollateralLendingPool.sol:294-312` | varios (`positionOf`) | HIGH |
| 4 | REQ-ORACLE-009 (el NAV con salto se guarda) | `NAVOracle.sol:53-59` | `test_CircuitBreakerOnJump` (0,99 tras `resume`) | HIGH |
| 5 | REQ-DEMO-003 (qué concede el alta) | `DemoOnboarding.sol:59-72` | `test_DemoOnboarding` (sin comprobar EURd) | HIGH |
| 6-36 | REQ-KYC-004/005/006, REQ-TOKEN-008/009, REQ-ORACLE-007/008/011/012, REQ-CREDIT-012…015/017/018/019, REQ-FEE-006/007, REQ-LIQ-006/007/009, REQ-RISK-005, REQ-DEMO-004/005, REQ-WEB-007…011, REQ-NFR-OBS-001, REQ-NFR-SEC-006 | ver la columna «Ref. código» de REQUIREMENTS §13 | sin test específico | MEDIUM |

> Excluidos de esta lista, porque contradicen o matizan un requisito importado y van a §3: REQ-FEE-005, REQ-ORACLE-010, REQ-OPS-003, REQ-OPS-004, REQ-OPS-005 y REQ-LIQ-008.
> ⚠ REQ-KYC-005, REQ-CREDIT-019 y REQ-FEE-006/007 describen comportamiento marcado como riesgo (F-01, F-02, F-03, F-06). Promoverlos a `[RECONCILED]` documenta la realidad, **no la aprueba**: el `spec-auditor` debe revisarlos.

### 2.2 Removed Features
Ninguna. Los requisitos sin código son: los 7 REQ-RM (roadmap, `planned`), REQ-NFR-SEC-003/004/005 (`planned`) y el despliegue (DIV-013, clasificado como implementación parcial).

### 2.3 Refactoring (referencias técnicas)

| # | Change | Old Reference | New Reference | Affected Docs |
|---|---|---|---|---|
| REF-01 | Nombre del token en la NatSpec | «tMMF» (`MMFShareToken.sol:9`, `CollateralLendingPool.sol:39,60`) | «BTMF» (SPEC, `Deploy.s.sol:54`, web) | `spec/domain.md` ENT-002 (añadir alias), comentarios del código (fuera del alcance de reconcile) |
| REF-02 | Ejecución de los tests | `web3/README.md:21` «ejecutados con el runner de Hardhat 3» | `forge test` con Foundry 1.3.5: 28/28 (2026-12-13) | `web3/README.md`, `spec/nfr.md` REQ-NFR-SEC-002 (ya actualizado) |

---

## 3. Divergences Requiring Decision

### 3.1 Behavioral Changes

#### DIV-003: Alcance de la pausa del pool
- **Spec:** INV-006 / REQ-OPS-001: «WHILE paused … SHALL reject `borrow` and `withdrawCollateral` and SHALL keep accepting `repay`» (SPEC.md:L80).
- **Code:** también bloquea `depositCollateral`; **no** bloquea `liquidate`, `setCreditLine` ni la liquidez (`CollateralLendingPool.sol:196,251-255`).
- **Tests:** `test_PauseBlocksBorrowButAllowsRepay` pasa (solo `borrow` y `repay`); el resto, sin test.
- **Clasificación:** BEHAVIORAL_CHANGE, MEDIUM (código reciente, sin test que lo discrimine).
- **Recomendación: (A) el código es correcto.** Reformular INV-006 para enumerar los bloqueos de aportar, disponer y retirar, y que devolver y liquidar sigan disponibles. Añadir TG-01.

#### DIV-005: Segregación de roles
- **Spec:** REQ-OPS-002 y SPEC §5.3 asignan 7 roles a 7 titulares distintos.
- **Code:** los constructores y `Deploy.s.sol:46-56` conceden todos los roles al deployer (REQ-OPS-005).
- **Tests:** ninguno sobre la topología de roles.
- **Clasificación:** BEHAVIORAL_CHANGE, MEDIUM.
- **Recomendación: (C) ambos.** Para la demo, aceptar la concentración (documentada en ADR-009). Para el piloto, crear un requisito y una tarea de reparto de roles, `renounceRole` y timelock (REQ-NFR-SEC-004/005).

#### DIV-006: Quién pausa el token
- **Spec:** REQ-NFR-CMP-002 y SPEC §8 («pausa de emergencia en token y pool», con Riesgos como guardián 24/7).
- **Code:** el token se pausa con `AGENT_ROLE`; no tiene `GUARDIAN_ROLE` (`MMFShareToken.sol:76-82`).
- **Tests:** `test_PauseBlocksTransfers` (con el banco, que tiene todos los roles; no discrimina).
- **Clasificación:** BEHAVIORAL_CHANGE, MEDIUM.
- **Recomendación: (A) el código es correcto**, si el agente de transferencias de la gestora es quien opera la pausa del token (modelo ERC-3643). Ajustar REQ-NFR-CMP-002: el guardián pausa el pool y el agente pausa el token.

#### DIV-009: La simulación no replica exactamente el contrato
- **Spec:** REQ-WEB-002, «with the same formulas as the contract» (SPEC.md:L100).
- **Code:** mismas fórmulas, pero con 7 diferencias (SD-01…07): guardas simplificadas, NAV que sube sin oráculo, retirada solo total, importes ×1 000.
- **Tests:** ninguno (TG-14).
- **Clasificación:** BEHAVIORAL_CHANGE, MEDIUM.
- **Recomendación: (A) el código es correcto** para una demo didáctica. Reformular REQ-WEB-002: «mismas fórmulas de devengo, LTV, HF y liquidación; guardas simplificadas; escala ×1 000». Añadir el test de paridad TG-14.

#### DIV-012: El diagrama de estados no refleja el código
- **Spec:** `specs/diagramas/estados-posicion.mmd` (publicado también en `/arquitectura` como SVG).
- **Code:** hay 5 transiciones que no aparecen (WF-002, ampliado por reverse-engineer: HF = 0 con solo línea, retirada parcial, posición bloqueada por KYC, liquidación insuficiente, deuda incobrable).
- **Tests:** parcial.
- **Clasificación:** BEHAVIORAL_CHANGE, MEDIUM (deriva de documentación).
- **Recomendación: (A) el código es correcto.** Regenerar el `.mmd`, el `.svg` y el `.png` desde `spec/workflows.md` WF-002, y copiar el SVG a `web/public/diagramas`.

### 3.2 Potential Bugs/Defects

#### DIV-002: INV-004 promete una garantía que el código no da
- **Spec:** INV-004 / REQ-LIQ-005: «tras liquidar el 50 % la posición vuelve a estar sana» (SPEC.md:L78).
- **Code:** `liquidate` no comprueba el HF después; con caídas profundas el HF sigue < 1 (`CollateralLendingPool.sol:251-277`).
- **Tests:** `test_LiquidationAfterNAVDrop` pasa con −8 %; no hay test para caídas profundas (TG-05).
- **Clasificación:** BUG_OR_DEFECT, MEDIUM (señal «contradice la spec en un área crítica de solvencia» con peso 2; el test existente no discrimina).
- **Recomendación: (C) ambos.** Reformular INV-004 para que solo se cumpla si la caída del NAV es ≤ X % desde el último LTV válido, o bien permitir un close factor del 100 % cuando HF < umbral crítico (cambio de código vía `req-change`).

#### DIV-004: `resume()` revalida un NAV caducado
- **Spec:** REQ-ORACLE-005 («leave the suspended state») y REQ-ORACLE-002 (caducidad por heartbeat); SPEC §8: «revisión humana».
- **Code:** `resume()` también pone `updatedAt = now` (`NAVOracle.sol:65`), así que un NAV de hace días vuelve a ser válido sin publicar uno nuevo.
- **Tests:** ninguno (TG-09).
- **Clasificación:** BUG_OR_DEFECT, MEDIUM (señal «validación más débil que la spec» con peso 2).
- **Recomendación: (B) la spec es correcta → defecto en el código.** `resume()` no debería tocar `updatedAt`, o debería exigir un `updateNAV` posterior. Tarea de corrección.

#### DIV-007: La comisión de apertura se describe «sobre el límite» en la web y en la NatSpec
- **Spec:** SPEC.md:L44 y REQ-FEE-003: «sobre el **aumento** del límite». El código del contrato cumple (`CollateralLendingPool.sol:176-177`).
- **Code:** la landing (`web/src/app/page.tsx:12`, «sobre el límite de la línea») y la NatSpec del pool (`CollateralLendingPool.sol:20`) dicen otra cosa.
- **Tests:** n/a (texto).
- **Clasificación:** BUG_OR_DEFECT, LOW (documentación de cara al público).
- **Recomendación: (B) la spec es correcta.** Corregir el texto de la landing y el comentario.

#### DIV-008: La landing afirma «24 h» como parámetro programado en los contratos
- **Spec:** REQ-ORACLE-006: 24 h en el piloto y **7 días en Amoy**.
- **Code:** la sección «Parámetros programados en los smart contracts» (`web/src/app/page.tsx:14,163`) muestra «24 h», pero el despliegue en Amoy usa 7 días (`Deploy.s.sol:49`). `PILOT.navHeartbeatHours` no se usa.
- **Tests:** n/a.
- **Clasificación:** BUG_OR_DEFECT, LOW.
- **Recomendación: (B)**: indicar «24 h (piloto) · 7 días (demo Amoy)» o leer `heartbeat()` de la cadena.

#### DIV-011: Nada impide desplegar `DemoOnboarding` en mainnet
- **Spec:** REQ-DEMO-002: «SHALL be deployed only on testnets»; ADR-008; NatSpec: «Nunca desplegar en mainnet».
- **Code:** `Deploy.s.sol` despliega `DemoOnboarding` y le concede `AGENT_ROLE`, `MINTER_ROLE` y `CREDIT_ROLE` **sin comprobar `block.chainid`**; el contrato tampoco lo comprueba. Ejecutar el script contra Polygon mainnet permitiría a cualquiera autoasignarse KYC y línea de crédito.
- **Tests:** ninguno.
- **Clasificación:** BUG_OR_DEFECT, **MEDIUM** (señal «validación más débil que la spec» con peso 2, en un área de seguridad).
- **Recomendación: (B) la spec es correcta.** Añadir una guarda `require(block.chainid == 80002 || block.chainid == 31337)` en el script, o en el constructor de `DemoOnboarding`. Tarea de corrección.

### 3.3 Ambiguous Cases

#### DIV-001: Interés «simple» frente a capitalización por interacción
- **Spec:** REQ-FEE-001 y SPEC.md:L67, «interés simple por segundo».
- **Code:** el interés se suma a `debt` en cada `_accrue`, así que el siguiente se calcula sobre él (REQ-FEE-005).
- **Tests:** `test_RevenueModelExampleFromWord` pasa, pero con un único periodo, donde simple y capitalizado coinciden.
- **Clasificación:** AMBIGUOUS, LOW (el test no discrimina entre spec y código).
- **Recomendación: (A).** Reformular REQ-FEE-001: «simple dentro de cada periodo entre interacciones; se capitaliza en cada interacción». El impacto económico es marginal (TG-07 lo cuantifica).

#### DIV-010: El alcance de ReentrancyGuard está mal redactado en el requisito
- **Spec:** REQ-NFR-SEC-001 (redactado en el import): «protect **state-changing** pool functions with ReentrancyGuard».
- **Code:** `nonReentrant` solo protege las 7 funciones que **mueven tokens**; `setCreditLine`, `set*Params`, `setTreasury` y `pause` no lo llevan (ni lo necesitan).
- **Clasificación:** AMBIGUOUS, LOW (SPEC.md solo dice «ReentrancyGuard»; la redacción la añadió el import).
- **Recomendación: (A).** Corregir el EARS: «functions that transfer tokens».

#### DIV-013: Despliegue pendiente (implementación parcial)
- **Spec:** REQ-WEB-006 (web pública en Vercel), SPEC §9 pasos 3-5, y la pestaña on-chain de REQ-WEB-003.
- **Code:** `deployed-addresses.json` tiene direcciones cero y `web3/deployments/` está vacío; la web muestra «Contratos aún no desplegados» (REQ-WEB-010).
- **Clasificación:** AMBIGUOUS (caso límite de implementación parcial, no REMOVED_FEATURE).
- **Recomendación: (D) diferir.** Es trabajo pendiente ya planificado por el usuario (después del recorrido SDD). Revisitar tras el despliegue.

---

## 4. Deferred Items

| # | Title | Type | Reason for Deferral | Revisit Recommendation |
|---|---|---|---|---|
| DIV-013 | Despliegue en Amoy y Vercel | AMBIGUOUS | Sin tokens de testnet; el usuario lo pospone a propósito | Tras `forge script … --rpc-url amoy` y el import en Vercel |

## 5. Artifacts Modified (aplicado)

### Decisiones aplicadas

| DIV | Tipo | Decisión | Acción realizada |
|---|---|---|---|
| 001 | AMBIGUOUS | A | REQ-FEE-001 reformulado (simple por periodo y capitalización por interacción) |
| 002 | BUG_OR_DEFECT | C | REQ-LIQ-005 e INV-004 acotados; **CR-001** abierta |
| 003 | BEHAVIORAL_CHANGE | A | REQ-OPS-001 e INV-006 incluyen `depositCollateral` y `liquidate` |
| 004 | BUG_OR_DEFECT | B | REQ-ORACLE-005 precisa que no reinicia la caducidad; REQ-ORACLE-010 marcado **DEFECT**; **TASK-DEF-001** |
| 005 | BEHAVIORAL_CHANGE | C | Nota en REQ-OPS-002; nuevo **REQ-NFR-SEC-007** (planned); **CR-002** abierta |
| 006 | BEHAVIORAL_CHANGE | A | REQ-NFR-CMP-002: el guardián pausa el pool y el agente pausa el token |
| 007 | BUG_OR_DEFECT | B | Nota en REQ-FEE-003; **TASK-DEF-002** |
| 008 | BUG_OR_DEFECT | B | REQ-ORACLE-006 ampliado («la web muestra el valor por entorno»); **TASK-DEF-003** |
| 009 | BEHAVIORAL_CHANGE | A | REQ-WEB-002 reformulado (guardas simplificadas, ×1 000) |
| 010 | AMBIGUOUS | A | REQ-NFR-SEC-001: «functions that transfer tokens» |
| 011 | BUG_OR_DEFECT | B | Nota en REQ-DEMO-002; **TASK-DEF-004** (High) |
| 012 | BEHAVIORAL_CHANGE | A | **TASK-DEF-005** (regenerar el diagrama) |
| 013 | AMBIGUOUS | D | Nota en REQ-WEB-006; diferido |

### Requirements Changes

| File | Changes |
|---|---|
| `requirements/REQUIREMENTS.md` | 41 filas de §13 → `RECONCILED` (36 automáticas + 5 por decisión: FEE-005, OPS-003, OPS-004, OPS-005, LIQ-008); REQ-ORACLE-010 → `DEFECT`; 7 REQ importados reformulados (FEE-001, LIQ-005, OPS-001, ORACLE-005, ORACLE-006, WEB-002, NFR-SEC-001, NFR-CMP-002) y 5 con nota (FEE-003, DEMO-002, OPS-002, WEB-006, ORACLE-005); +1 REQ-NFR-SEC-007 |

### Specification Changes

| File | Changes |
|---|---|
| `spec/domain.md` | INV-004 e INV-006 reformulados; alias tMMF en ENT-002 (REF-01) |
| `spec/nfr.md` | SEC-001 y CMP-002 reformulados; +SEC-007; `[INFERRED]` → `[RECONCILED]` |
| `task/TASK-DEFECTS.md` | **nuevo**: 5 tareas de defecto, 1 de documentación (REF-02) y 2 CR |

**Código: sin cambios** (`web3/src`, `web3/test`, `web/src` intactos).

## 6. Pipeline Cascade Impact (aplicado)

| Stage | Efecto |
|---|---|
| requirements-engineer, specifications-engineer | se actualizan los hashes |
| spec-auditor | sigue `pending`, y debe ejecutarse **después** de aplicar la reconciliación |
| test-planner | **stale**: añadir los escenarios de DIV-002, DIV-004 y DIV-011 |
| plan-architect, task-generator | **stale**: tareas de defecto nuevas |

## 7. Next Steps

1. ✅ Decisiones aplicadas (ver §5).
2. `/sdd:spec-auditor` sobre los artefactos reconciliados.
3. Cambios de código derivados (DIV-004, DIV-011 y, si se decide, DIV-002, DIV-007, DIV-008 y F-01): `/sdd:req-change`, y después `/sdd:task-implementer`.
