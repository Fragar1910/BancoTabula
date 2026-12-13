# Requisitos no funcionales · escenarios de calidad

> Generado por `sdd:import` el 2026-12-13 desde `specs/SPEC.md` §5.3, §8 y §9. [IMPORTED]
> Los requisitos están definidos en `requirements/REQUIREMENTS.md` §11. Aquí se detalla cómo se verifica cada uno.

| ID | Atributo | Estímulo → respuesta esperada | Verificación | Estado |
|---|---|---|---|---|
| REQ-NFR-SEC-001 | Seguridad (contratos) | Llamada reentrante a una función del pool que transfiere tokens → revierte *(RECONCILED DIV-010)* | Revisión de código: `nonReentrant` en las funciones que mueven fondos | active |
| REQ-NFR-SEC-002 | Seguridad (pruebas) | `forge test` → la suite cubre INV-001…006, con fuzz de INV-002 de ≥ 256 ejecuciones; sin número fijo de tests *(CR-015)* | `forge test -vv` (última ejecución 2026-12-13: 31/31 con Foundry 1.3.5) | **parcial**: INV-003 (retirada con obligaciones), INV-004(b/c) e INV-006 (aportar y retirar) pendientes de TG-02, TG-05 y TG-01 *(AUDIT CON-004)* |
| REQ-NFR-SEC-003 | Seguridad (auditoría) | Antes del piloto → informe de auditoría externa sin hallazgos críticos abiertos | Informe del auditor | planned |
| REQ-NFR-SEC-004 | Custodia de claves | Firma de una operación con rol → mediante MPC/HSM, nunca con una clave en claro | Procedimiento operativo del banco | planned |
| REQ-NFR-SEC-005 | Gobierno de cambios | `setRiskParams` / `setFeeParams` → retardo de timelock antes de surtir efecto | Despliegue con `TimelockController` | planned |
| REQ-NFR-CMP-001 | Cumplimiento (PBC/FT) | Dirección no verificada intenta recibir BTMF o usar el pool → rechazo | Tests de INV-001 | active |
| REQ-NFR-CMP-002 | Resiliencia operativa (DORA) | Incidente → el guardián pausa el pool y el agente pausa el token; devolver y liquidar siguen disponibles *(RECONCILED DIV-006)* | Tests de INV-006; matriz de roles | active |
| REQ-NFR-CMP-003 | Modelo de red | Red pública (Polygon como objetivo; demo en Sepolia, ADR-013) con acceso restringido por whitelist, sin consorcio | Arquitectura | active |
| REQ-NFR-LIQ-001 | Riesgo de liquidez | Caída del NAV el fin de semana → el banco liquida el 50 % con bonus del 2 %; la posición vuelve a estar sana si el HF previo es ≥ 0,9335 (caída ≤ 12,1 % desde LTV 80 %); si no, se liquida en llamadas sucesivas *(AUDIT CON-003)* | Tests de INV-004 (TG-05) | active |
| REQ-NFR-AVL-001 | Disponibilidad | Petición de crédito un viernes a las 19:00 → préstamo recibido en minutos (**valor pendiente**: p95 y confirmaciones, AUDIT AMB-002, deferred) | Demo on-chain (WF-001) | active |
| REQ-NFR-SEC-007 | Segregación de funciones | Despliegue del piloto → cada rol en su cuenta custodiada; el deployer sin roles | Script de reparto y `hasRole` por rol | planned *(CR-002)* |
| REQ-NFR-OBS-001 | Observabilidad | Mutación de estado → evento on-chain (excepto `suspend` y `setEnabled`) | Revisión de `spec/contracts.md` | active [RECONCILED] |
| REQ-NFR-SEC-006 | Seguridad (contratos) | Movimiento de tokens en el pool → SafeERC20; error con parámetros | Revisión de código | active [RECONCILED] |
| REQ-NFR-DEP-001 | Desplegabilidad | Clon limpio → seguir §9 deja la web en Vercel con las direcciones de la testnet de la demo (Sepolia; ADR-013) | Ejecución de los 6 pasos de SPEC.md §9 | active |

## Controles de riesgo (SPEC.md §8)

| Riesgo | Control | NFR / REQ |
|---|---|---|
| Smart contract | OpenZeppelin 5, ReentrancyGuard, límites de parámetros, suite de tests por invariante (31 a 13/12/2026) y auditoría externa en el piloto | REQ-NFR-SEC-001…003, REQ-RISK-002, REQ-RISK-003 |
| Oráculo del NAV | Caducidad, cortacircuitos del 0,5 % y revisión humana (`resume`) | REQ-ORACLE-002…005 |
| Crimen financiero | Whitelist en token y pool, baja inmediata y congelación | REQ-NFR-CMP-001, REQ-KYC-003, REQ-TOKEN-003 |
| Liquidez de fin de semana | LTV 80/85, close factor 50 % y el banco como liquidador | REQ-NFR-LIQ-001, REQ-LIQ-001…009 |
| Operacional (DORA) | Pausa de emergencia y roles separados | REQ-NFR-CMP-002, REQ-OPS-001…005 |
| Prenda legal | `forcedTransfer` del agente | REQ-TOKEN-004 |
