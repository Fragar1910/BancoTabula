# Findings Report — Reverse Engineering

> Generado por `sdd:reverse-engineer` (fase 10) el 2026-12-13 · Commit base `1a62408` (código en `cdc113c`)
> Alcance: `web3/src`, `web3/script`, `web3/test`, `web/src`. **Ningún fichero de código se ha modificado.**
> Detalle técnico en `reverse-engineering/ANALYSIS.md` (IR-xx, SD-xx) y `reverse-engineering/TEST-ANALYSIS.md` (TG-xx).

## Executive Summary

- **Total de hallazgos:** 28
- **Por severidad:** CRITICAL: 0 · HIGH: 2 · MEDIUM: 11 · LOW: 9 · INFO: 6
- **Por tipo:** `[IMPLICIT-RULE]` 14 · `[TECH-DEBT]` 6 · `[WORKAROUND]` 3 · `[DEAD-CODE]` 2 · `[ORPHAN]` 2 · `[INFRASTRUCTURE]` 1
- **Visibles en la presentación del 15/12:** F-01, F-09 y F-15. Se pueden explicar como «hallazgos del método» o corregir con `/sdd:req-change`.
- **Bloqueantes para el piloto (no para la demo):** F-02, F-03 y F-05.

## Critical & High Severity Findings

### F-02: La identidad del pool caduca y bloquea todo el colateral
- **Marcador:** `[IMPLICIT-RULE]` · **Severidad:** HIGH · **Ref.:** IR-03, `Deploy.s.sol:74-75`, `MMFShareToken.sol:96-102`
- **Descripción:** el pool necesita KYC propio (tipo 9) para recibir y enviar BTMF. El despliegue lo registra con 365 días. Al caducar, `depositCollateral`, `withdrawCollateral` y `liquidate` (que transfiere el colateral) revierten para **todos** los clientes.
- **Requisitos afectados:** REQ-KYC-005, REQ-CREDIT-002/008, REQ-LIQ-002.
- **Acción recomendada:** eximir las direcciones de infraestructura de la caducidad o renovarlas de forma automática; test TG-04.

### F-03: Con el KYC caducado, el cliente no puede recuperar su colateral
- **Marcador:** `[IMPLICIT-RULE]` · **Severidad:** HIGH · **Ref.:** IR-02, `CollateralLendingPool.sol:107-110,230`, `MMFShareToken.sol:96`
- **Descripción:** sin KYC vigente, el cliente solo puede devolver; no puede retirar (por `onlyVerified` y porque el token rechaza un destino no verificado). En la demo, los visitantes tienen KYC de **30 días**: pasado ese plazo, su BTMF queda atrapado en el pool.
- **Requisitos afectados:** REQ-CREDIT-019, REQ-DEMO-003.
- **Acción recomendada:** decidir la política (¿retirada permitida tras devolver todo?, ¿retirada vía `forcedTransfer` del agente?); test TG-03.

## Medium Severity Findings

| ID | Marcador | Hallazgo | Ref. | Acción |
|---|---|---|---|---|
| F-01 | `[IMPLICIT-RULE]` | Tras el alta y antes de aportar colateral, el HF es 0 (la comisión de apertura cuenta como deuda sin colateral). La UI lo muestra como **0,00 en rojo**, en la simulación y on-chain; el banco podría «liquidar» una posición vacía. | IR-01, SD-07 | Mostrar «—» sin colateral o cobrar la apertura al disponer; TG-13 |
| F-04 | `[IMPLICIT-RULE]` | `resume()` pone `updatedAt = now`: un NAV caducado vuelve a ser válido sin publicar uno nuevo. | IR-06 | Exigir publicación tras `resume` o no tocar `updatedAt`; TG-09 |
| F-05 | `[IMPLICIT-RULE]` | Todos los roles de todos los contratos están en la clave del deployer; la separación de SPEC §5.3 no existe on-chain. | IR-20, ADR-009 | Script de reparto de roles, `renounceRole` del deployer, timelock y MPC para el piloto |
| F-06 | `[IMPLICIT-RULE]` | La custodia se devenga con `latestNAV()` sin validar, también con el oráculo suspendido tras un salto erróneo. | IR-05 | Usar el último NAV válido; TG-08 |
| F-07 | `[IMPLICIT-RULE]` | INV-004 («tras liquidar el 50 % vuelve a estar sana») no está garantizado: con caídas profundas el HF sigue < 1. | IR-13 | Reformular INV-004 o permitir close factor del 100 % si HF < umbral; TG-05 |
| F-08 | `[TECH-DEBT]` | `simulator.ts` duplica las fórmulas del pool sin tests de paridad. | ADR-006, SD-01…07 | Vectores de prueba compartidos; TG-14 |
| F-09 | `[TECH-DEBT]` | Las cifras de la simulación (10 M BTMF, línea de 5 M€) y las on-chain (10 000 BTMF, línea de 5 000) no coinciden: el público puede pensar que son dos productos distintos. | SD-05 | Explicarlo en la presentación (escala ×1 000) o alinear las constantes |
| F-10 | `[IMPLICIT-RULE]` | La deuda incobrable solo emite `BadDebt`; no se cancela ni se provisiona. | IR-14 | Definir la política de write-off |
| F-11 | `[IMPLICIT-RULE]` | No se puede liquidar con el oráculo suspendido: en una caída real que active el cortacircuitos, la liquidación espera a la revisión humana. | IR-12, ADR-002 | Documentar el SLA del guardián (DORA) o permitir liquidar con NAV suspendido al guardián |
| F-13 | `[TECH-DEBT]` | Sin CI y sin tests de la web (0 tests). | — | GitHub Actions: `forge test` + `next build`; TG-15 |
| F-14 | `[WORKAROUND]` | Alias de webpack a `false` para dependencias opcionales de RainbowKit/WalletConnect y `--webpack` forzado. | `next.config.ts:4-21`, `package.json` | Revisar con cada actualización de RainbowKit/Next |

## Low Severity & Informational

| ID | Marcador | Sev. | Hallazgo | Ref. |
|---|---|---|---|---|
| F-12 | `[IMPLICIT-RULE]` | LOW | El interés se capitaliza en cada interacción (SPEC dice «simple»). | IR-04 |
| F-15 | `[TECH-DEBT]` | LOW | La landing dice «24 h» (Amoy: 7 días) y «apertura sobre el límite» (código: sobre el **aumento**). | `app/page.tsx:12,14` |
| F-16 | `[TECH-DEBT]` | LOW | `PILOT` está copiado a mano de `Deploy.s.sol`; `0.85` y `CLOSE_FACTOR` están fijados en los componentes. | ANALYSIS §6 |
| F-17 | `[TECH-DEBT]` | LOW | `npm run lint` sin eslint instalado. | `package.json` |
| F-18 | `[IMPLICIT-RULE]` | LOW | `mint` y `burn` funcionan con el token en pausa; `burn` ignora congelación y KYC. | IR-08 |
| F-19 | `[IMPLICIT-RULE]` | LOW | Se puede reducir la línea por debajo de la deuda; volver a subirla cobra de nuevo la apertura. | IR-16 |
| F-20 | `[INFRASTRUCTURE]` | LOW | `NAVOracle.suspend()` y `DemoOnboarding.setEnabled()` no emiten eventos. | IR-23 |
| F-25 | `[WORKAROUND]` | LOW | Sin `projectId` de WalletConnect se usa uno ficticio y solo billeteras inyectadas. | `lib/wagmi.ts:17-33` |
| F-28 | `[WORKAROUND]` | LOW | Heartbeat de 7 días en Amoy para que el NAV no caduque durante la demo. | `Deploy.s.sol:49` |
| F-21 | `[DEAD-CODE]` | INFO | `sim.advance()` y `PILOT.navHeartbeatHours` no se usan. | `simulator.ts:121`, `config/contracts.ts:29` |
| F-22 | `[DEAD-CODE]` | INFO | El comentario dice «recorre los 9 pasos» y `STEPS` tiene 8. | `SimulatedDemo.tsx:62` |
| F-23 | `[ORPHAN]` | INFO | `StressCompare` no estaba en SPEC; ahora es REQ-WEB-007 `[INFERRED]`. Falta la fuente del preset «Dic. 2026: −28 % en 7 días» y de la sensibilidad 1/50 del monetario. | `StressCompare.tsx:17-34` |
| F-24 | `[ORPHAN]` | INFO | `utilizationBps`, los totales, `setTreasury`, `suspend`, `setConfig` y `setIdentityRegistry`; ahora cubiertos por requisitos `[INFERRED]`. | ANALYSIS §8 |
| F-26 | `[IMPLICIT-RULE]` | INFO | País y tipo de inversor se guardan pero no se usan en ninguna regla. | IR-22 |
| F-27 | `[IMPLICIT-RULE]` | INFO | `DemoOnboarding` permite autoasignarse KYC: correcto en testnet, **prohibido en mainnet**. | IR-21, ADR-008 |

## Statistics

### Dead Code Inventory
| Tipo | Nº | LOC aprox. |
|---|---|---|
| Funciones sin uso | 1 | 5 |
| Constantes sin uso | 1 | 1 |

### Tech Debt Summary
| Tipo | Nº | Severidad máx. |
|---|---|---|
| Duplicación de lógica y parámetros | 3 (F-08, F-09, F-16) | MEDIUM |
| Herramientas y CI ausentes | 2 (F-13, F-17) | MEDIUM |
| Documentación de la UI desalineada | 1 (F-15) | LOW |

### Workaround Registry
| ID | Motivo | Riesgo al actualizar |
|---|---|---|
| F-14 | Dependencias opcionales de RainbowKit en el bundle | Alto (rompe el build) |
| F-25 | Sin cuenta de WalletConnect | Bajo |
| F-28 | Evitar que el NAV caduque en la demo | Bajo (no usar en el piloto) |

## Traceability Impact

| Métrica | Valor |
|---|---|
| Requisitos funcionales | 88 (48 importados + 40 inferidos) |
| REQ con referencia a código | 87/88 (REQ-WEB-006, el despliegue en Vercel, sigue pendiente) |
| REQ Critical con test completo | 15/21 (4 parciales, 1 sin test, 1 indirecto) |
| Invariantes con test | INV-001…006: 6/6 (INV-004 solo para caídas moderadas); INV-007…010: 0/4 |
| Casos de uso con tarea retroactiva | 15/15 |
| Código sin requisito (orphan) tras el reverse-engineer | 0 |

**Cadena:** REQ → UC → WF → contrato (`spec/contracts.md`) → TASK → código, completa. El eslabón BDD → test está **parcial**: 28 tests existentes y 15 escenarios propuestos en `test/TEST-PLAN.md`.
