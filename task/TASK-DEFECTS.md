# Tareas de defecto y peticiones de cambio · reconcile 2026-12-13

> Generado por `sdd:reconcile` a partir de las decisiones B y C de `reconciliation/RECONCILIATION-REPORT.md`.
> Estado: **pendientes**. Las implementará `/sdd:task-implementer`; las peticiones de cambio (CR) se tramitan antes con `/sdd:req-change`.
> Reconcile **no modifica código**: estas tareas son la vía para hacerlo.

---

## TASK-DEF-001: `resume()` no debe revalidar un NAV caducado

- [x] **Status:** Completed (2026-12-13) · forge test 31/31
- **Origen:** DIV-004 (BUG_OR_DEFECT, decisión B: la spec gana) · F-04 · IR-06
- **Refs:** REQ-ORACLE-005, REQ-ORACLE-002, REQ-ORACLE-010 (comportamiento defectuoso actual)
- **Prioridad:** High
- **Files:** `web3/src/NAVOracle.sol:63-67` · test nuevo en `web3/test/NAVOracle.t.sol`
- **Commit message:** `fix(oracle): resume() no reinicia la caducidad del NAV`
- **Revert strategy:** `git revert` del commit (cambio aislado en una función)

### Acceptance Criteria
```gherkin
Given un NAV publicado hace heartbeat + 1 s y el oráculo suspendido
When el guardián llama a resume()
Then suspended = false
And getNAV() revierte con StaleNAV hasta que se publique un NAV nuevo
```
- **Nota:** `test_LiquidationAfterNAVDrop` llama a `updateNAV` y después a `resume` en el mismo bloque, así que debe seguir pasando.

---

## TASK-DEF-002: Texto de la comisión de apertura («sobre el aumento del límite»)

- [x] **Status:** Completed (2026-12-13) · next build + HTML de / verificado; forge test 31/31
- **Origen:** DIV-007 (BUG_OR_DEFECT, B) · F-15
- **Refs:** REQ-FEE-003
- **Prioridad:** Medium (visible en la presentación)
- **Files:** `web/src/app/page.tsx:12` (`h: "sobre el límite de la línea"` → `"sobre el aumento del límite"`), `web3/src/CollateralLendingPool.sol:20` (NatSpec)
- **Commit message:** `docs(web,pool): la apertura se cobra sobre el aumento del límite`
- **Revert strategy:** `git revert`

### Acceptance Criteria
```gherkin
Given la landing en /
Then la tarjeta «Comisión de apertura» indica «sobre el aumento del límite»
```

---

## TASK-DEF-003: Caducidad del NAV por entorno en la landing

- [x] **Status:** Completed (2026-12-13) · next build + HTML de / verificado
- **Origen:** DIV-008 (BUG_OR_DEFECT, B) · F-15 · F-21 (`navHeartbeatHours` sin uso)
- **Refs:** REQ-ORACLE-006
- **Prioridad:** Medium (visible en la presentación)
- **Files:** `web/src/app/page.tsx:14`, `web/src/config/contracts.ts:29`
- **Commit message:** `fix(web): mostrar heartbeat 24 h (piloto) · 7 días (Amoy)`
- **Revert strategy:** `git revert`

### Acceptance Criteria
```gherkin
Given la sección «Parámetros programados en los smart contracts»
Then la tarjeta «Oráculo NAV» muestra «24 h (piloto) · 7 días (demo Amoy) · 0,5 %»
And el valor sale de PILOT (sin literales fijados en el JSX)
```

---

## TASK-DEF-004: Impedir el despliegue de `DemoOnboarding` fuera de testnet

- [x] **Status:** Completed (2026-12-13) · forge test 30/30
- **Origen:** DIV-011 (BUG_OR_DEFECT, B) · ADR-008
- **Refs:** REQ-DEMO-002, REQ-DEMO-003
- **Prioridad:** **High** (seguridad: cualquiera podría autoasignarse KYC y línea en mainnet)
- **Files:** `web3/src/demo/DemoOnboarding.sol` (constructor) y/o `web3/script/Deploy.s.sol`; test nuevo en `web3/test/CollateralLendingPool.t.sol`
- **Commit message:** `fix(demo): DemoOnboarding solo se despliega en Amoy (80002) o Anvil (31337)`
- **Revert strategy:** `git revert`

### Acceptance Criteria
```gherkin
Given block.chainid = 137 (Polygon mainnet)
When se despliega DemoOnboarding
Then el constructor revierte con UnsupportedChain(137)

Given block.chainid ∈ {80002, 31337}
When se despliega DemoOnboarding
Then el despliegue tiene éxito y test_DemoOnboarding sigue pasando
```
- **Nota:** en el fixture, `vm.chainId` de Foundry es 31337 por defecto, así que los tests existentes no se ven afectados.

---

## TASK-DEF-005: Regenerar el diagrama de estados de la posición

- [ ] **Status:** Pending
- **Origen:** DIV-012 (BEHAVIORAL_CHANGE, A: deriva de documentación)
- **Refs:** WF-002 (`spec/workflows.md`)
- **Prioridad:** Low
- **Files:** `specs/diagramas/estados-posicion.mmd` → `.svg` y `.png`; copiar a `web/public/diagramas/estados-posicion.svg`
- **Commit message:** `docs(diagramas): estados de la posición alineados con WF-002`
- **Revert strategy:** `git revert`

### Acceptance Criteria
```gherkin
Given estados-posicion.mmd regenerado
Then incluye: bloqueada por KYC (solo repay/liquidate), retirada parcial desde Endeudada y deuda incobrable
And /arquitectura muestra el SVG nuevo
```

---

## TASK-DOC-001: README de web3, runner de tests

- [ ] **Status:** Pending
- **Origen:** REF-02 (REFACTORING)
- **Files:** `web3/README.md:21`
- **Cambio:** sustituir «ejecutados con el runner de Solidity de Hardhat 3» por «`forge test` (Foundry 1.3.5): 28/28 en verde (13/12/2026)».
- **Prioridad:** Low

---

## TASK-DEF-006: Tarjeta «Oráculo NAV» compacta

- [x] **Status:** Completed (2026-12-13) · next build + HTML de / verificado (sustituye el criterio visual de TASK-DEF-003)
- **Origen:** IF-DEF-003 → `changes/CHANGE-REPORT-2026-12-13-002.md` §7.3 (decisión del usuario: sin cambio de requisito)
- **Refs:** REQ-ORACLE-006, TASK-DEF-003
- **Prioridad:** Low (visible en la presentación)
- **Files:** `web/src/app/page.tsx`
- **Commit message:** `fix(web): tarjeta del oráculo compacta (24 h · 0,5 %; 7 días en Amoy en la descripción)`
- **Revert strategy:** `git revert` (SAFE)

### Acceptance Criteria
```gherkin
Given la landing en /
Then el valor de la tarjeta «Oráculo NAV» es «24 h · 0,5 %» (una línea, como el resto)
And la descripción es «7 días en la demo de Amoy · caducidad y cortacircuitos»
And los tres números salen de PILOT
```

---

## TASK-DEF-007: Soporte de Sepolia como red de la demo (adaptativo)

- [ ] **Status:** Pending
- **Origen:** CHG-2026-12-13-003 §7.3 · ADR-013
- **Refs:** REQ-DEMO-002, REQ-WEB-005, REQ-ORACLE-006, REQ-NFR-DEP-001
- **Prioridad:** High (bloquea el despliegue on-chain de la demo)
- **Files:** `web3/src/demo/DemoOnboarding.sol`, `web3/test/CollateralLendingPool.t.sol`, `web3/foundry.toml`, `web3/.env.example`, `web3/script/Deploy.s.sol` (comentario de uso), `web/src/lib/wagmi.ts`, `web/src/config/contracts.ts`, `web/src/components/providers/Web3Provider.tsx`, `web/src/components/demo/OnchainDemo.tsx`, `web/src/components/demo/TxHistory.tsx`, `web/src/app/demo/page.tsx`, `web/src/app/page.tsx`, `web/src/app/layout.tsx`, `web/.env.example`
- **Commit message:** `feat(demo): Sepolia como red de la demo (ADR-013)`
- **Revert strategy:** `git revert` (SAFE; Amoy y Anvil siguen soportadas)

### Acceptance Criteria
```gherkin
Given block.chainid = 11155111
When se despliega DemoOnboarding
Then tiene éxito (y 137 sigue revirtiendo con UnsupportedChain)

Given deployed-addresses.json con chainId 11155111
Then la web ofrece Sepolia en RainbowKit, el explorador es sepolia.etherscan.io
And la pestaña on-chain y /demo nombran «Ethereum Sepolia»
And ningún RPC por defecto apunta a rpc-amoy.polygon.technology
```

---

## Peticiones de cambio (para `/sdd:req-change`)

| ID | Origen | Propuesta | Requisitos | Prioridad |
|---|---|---|---|---|
| CR-001 | DIV-002 (C) · F-07 · IR-13 | Permitir un close factor del 100 % cuando HF < umbral crítico (p. ej. 0,95), o que `liquidate` compruebe el HF resultante, para que INV-004 se cumpla siempre | REQ-LIQ-003, REQ-LIQ-005, INV-004 | Medium (piloto) |
| CR-002 | DIV-005 (C) · F-05 | Script de reparto de roles para el piloto: titulares de §5.3, `renounceRole` del deployer, `TimelockController` para RISK y ADMIN | REQ-NFR-SEC-004/005/007, REQ-OPS-002 | High (piloto) |

## Hallazgos del reverse-engineer candidatos a `req-change` (fuera de reconcile)

| Hallazgo | Por qué no es divergencia | Sugerencia |
|---|---|---|
| F-01 (HF = 0,00 en rojo tras el alta) | SPEC no dice nada; el código y REQ-FEE-007 coinciden | `req-change`: mostrar «—» en la UI cuando no hay colateral (visible el 15/12) |
| F-09 (simulación ×1 000 frente a on-chain) | Documentado en REQ-WEB-002 (DIV-009, A) | Explicarlo en la presentación o alinear |
| F-02 / F-03 (caducidad de KYC del pool y del cliente) | Comportamiento reconciliado como real (REQ-KYC-005, REQ-CREDIT-019) | `req-change` antes del piloto |
