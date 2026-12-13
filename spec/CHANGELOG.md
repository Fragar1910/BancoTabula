# CHANGELOG · especificaciones Banco Tabula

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
