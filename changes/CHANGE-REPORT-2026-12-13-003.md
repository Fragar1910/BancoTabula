# Change Report — Red de la demo: Sepolia (adaptativo)

> **Report ID:** CHG-2026-12-13-003 · **Date:** 2026-12-13 · **Spec:** v1.2.0 → v1.3.0
> **Change Requests:** 4 MODIFY (CR-016…019) + ADR-013 · **ISO 14764:** Adaptive (cambio de plataforma de la demo)
> **Origen:** el despliegue en Amoy es inviable (0 POL en Amoy; faucets bloqueados; RPC por defecto caído); la cuenta de pruebas tiene 0,082 ETH en Sepolia
> **Alignment audit:** ALIGNED · **Breaking:** No (Amoy y Anvil siguen soportadas)

## Cambios
| CR | REQ | Antes | Después |
|---|---|---|---|
| CR-016 | REQ-DEMO-002 | «only on testnets» | Amoy (80002), Sepolia (11155111), Anvil (31337) |
| CR-017 | REQ-WEB-005 | Amoy y Anvil | + Sepolia; red según `deployed-addresses.json`; RPC operativos |
| CR-018 | REQ-ORACLE-006 | «7 days on Amoy» | «7 days on the demo testnet» |
| CR-019 | REQ-NFR-DEP-001 | «direcciones de Amoy» | Testnet de la demo (ADR-013) |

## Clarificaciones
| Q | Respuesta |
|---|---|
| ¿Red de la demo? | Sepolia (opción A, usuario) |
| ¿Cuenta de despliegue? | `0x31aE…6645` (el usuario la declara cuenta de pruebas; tiene POL de mainnet: se avisó del riesgo) |

## Context for Implementation (§7.3) — tarea a registrar
**TASK-DEF-007** · High · Refs: REQ-DEMO-002, REQ-WEB-005, REQ-ORACLE-006, ADR-013
- `DemoOnboarding`: aceptar 11155111 (test `test_DemoOnboardingDeploysOnSepolia`; mainnet 137 sigue revirtiendo).
- Web: chain `sepolia` en wagmi, explorador `sepolia.etherscan.io`, RPC por defecto de PublicNode (Amoy y Sepolia), nombres de red dinámicos en la pestaña on-chain y en `/demo`, texto «7 días en la demo (testnet)».
- `foundry.toml` y `.env.example`: endpoint `sepolia` y RPC de Amoy operativo.

## Cascada (manual)
`task-implementer --task TASK-DEF-007` → despliegue (`forge script … --rpc-url sepolia --broadcast`) → `update-abi.sh 11155111` → push (Vercel redeploy).
