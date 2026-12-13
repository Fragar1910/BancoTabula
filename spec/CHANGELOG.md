# CHANGELOG · especificaciones Banco Tabula

## v1.3.0 — 2026-12-13 (adaptativo)

### Added
- ADR-013: la demo pública se despliega en Ethereum Sepolia; Amoy y Anvil siguen soportadas; Polygon sigue siendo el objetivo

### Changed
- REQ-DEMO-002: redes permitidas para DemoOnboarding: 80002, 11155111, 31337 (CR-016)
- REQ-WEB-005: + Sepolia; red on-chain según `deployed-addresses.json`; RPC por defecto operativos (CR-017)
- REQ-ORACLE-006: 7 días en la testnet de la demo (CR-018)
- REQ-NFR-DEP-001 y notas de REQ-NFR-CMP-003 y del glosario (CR-019)

### Change Report
Ver `changes/CHANGE-REPORT-2026-12-13-003.md`.

## v1.2.0 — 2026-12-13

### Deprecated
- REQ-ORACLE-010: `resume()` reiniciaba `updatedAt`. Defecto corregido en TASK-DEF-001 (`c6bef76`) (CR-014, IF-DEF-001)

### Changed
- REQ-NFR-SEC-002: cumplimiento medido por invariante, no por número de tests; `nfr.md` 28/28 → 31/31 (CR-015, IF-DEF-002)
- `contracts.md` §3 y WF-003: se eliminan las notas ⚠ sobre el defecto de `resume()` (CR-014)
- REQ-ORACLE-005: anotado como resuelto

### Change Report
Ver `changes/CHANGE-REPORT-2026-12-13-002.md`.

## v1.1.0 — 2026-12-13

### Added
- REQ-RISK-006: tarifas desde su fecha efectiva (CR-011, AUDIT IMP-001) · planned (CR-003)
- REQ-RISK-007: timelock de 48 h para cambios de RiskParams y FeeParams (CR-012, AUDIT SIL-004) · planned (CR-003)
- REQ-CREDIT-020: rescate del colateral de un prestatario sin KYC por `GUARDIAN_ROLE` (CR-013, AUDIT SIL-001) · planned (CR-004)

### Changed
- REQ-CREDIT-006: el NAV válido solo se exige para retirar con obligaciones (CR-006)
- REQ-LIQ-005: condición HF_pre ≥ h\* = 0,9335 en lugar de «caída moderada» (CR-007)
- REQ-KYC-005: identidades de infraestructura sin caducidad (CR-008) · código: CR-005
- REQ-NFR-SEC-002: estado active → partial (CR-009)
- REQ-DEMO-001: grifo con ventana deslizante de 24 h (CR-010)
- UC-016: actor = `GUARDIAN_ROLE`; ADR-010: retardo de 48 h; `contracts.md` §7: rescate en la matriz de roles

### Change Report
Ver `changes/CHANGE-REPORT-2026-12-13-001.md`.

## v1.0.0 — 2026-12-13
Línea base: `import` (SPEC.md) → `reverse-engineer` → `reconcile` → `spec-auditor` AUDIT-v1.0 (+ `--fix`, tag `AUDIT-v1.0-resolved`).
