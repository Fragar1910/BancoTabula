# Inventario del código · reverse-engineer fase 2

> Generado: 2026-12-13 · Commit base: `1a62408` · Alcance: `web3/src`, `web3/script`, `web3/test`, `web/src`
> Excluidos: `web3/lib` (OpenZeppelin 5.4 y forge-std 1.11, vendorizados), `web3/out`, `web3/cache`, `web/node_modules`, `web/src/lib/contracts/*.ts` (ABIs autogenerados)

## 1. Ficheros fuente

### web3 (Solidity 0.8.28, Foundry 1.3.5, EVM cancun)

| Fichero | LOC | Capa | Depende de |
|---|---|---|---|
| `src/CollateralLendingPool.sol` | 414 | Dominio (crédito) | OZ AccessControl, Pausable, ReentrancyGuard, SafeERC20, Math · IIdentityRegistry · INAVOracle |
| `src/MMFShareToken.sol` | 106 | Dominio (activo) | OZ ERC20, AccessControl, Pausable · IIdentityRegistry |
| `src/NAVOracle.sol` | 92 | Dominio (precio) | OZ AccessControl · INAVOracle |
| `src/IdentityRegistry.sol` | 52 | Dominio (cumplimiento) | OZ AccessControl · IIdentityRegistry |
| `src/EuroStablecoinMock.sol` | 35 | Infraestructura de demo | OZ ERC20, AccessControl |
| `src/demo/DemoOnboarding.sol` | 78 | Infraestructura de demo | IdentityRegistry, MMFShareToken, EuroStablecoinMock, CollateralLendingPool |
| `src/interfaces/IIdentityRegistry.sol` | 21 | Contrato de interfaz | — |
| `src/interfaces/INAVOracle.sol` | 16 | Contrato de interfaz | — |
| `script/Deploy.s.sol` | 109 | Despliegue | todos |
| `script/PublishNAV.s.sol` | 24 | Operación | NAVOracle |
| `update-abi.sh`, `anvil-local.sh` | 22 + 47 | Herramientas | forge, node |

### web (TypeScript estricto, Next.js 16.5 App Router, React 19.2)

| Fichero | LOC | Capa |
|---|---|---|
| `app/page.tsx` | 223 | UI: landing, parámetros y modelo de ingresos |
| `app/demo/page.tsx` | 40 | UI: tres pestañas (estrés, simulación, on-chain) |
| `app/arquitectura/page.tsx` | 71 | UI: diagramas SVG |
| `app/layout.tsx`, `globals.css` | 39 + 53 | UI: layout y tema |
| `components/demo/StressCompare.tsx` | 234 | UI y modelo: bitcoin frente al monetario |
| `components/demo/SimulatedDemo.tsx` | 172 | UI: recorrido guiado y demo automática |
| `components/demo/OnchainDemo.tsx` | 181 | UI e integración con los contratos |
| `components/demo/PositionPanel.tsx` | 75 | UI: panel de posición |
| `components/demo/TxHistory.tsx` | 115 | UI: historial de transacciones |
| `components/layout/Header.tsx`, `components/ui/*`, `providers/Web3Provider.tsx` | 43 + 77 + 32 | UI e infraestructura |
| `lib/simulator.ts` | 202 | Dominio duplicado: réplica de las fórmulas del pool |
| `config/contracts.ts` | 43 | Configuración: direcciones y constantes `PILOT` |
| `lib/wagmi.ts` | 35 | Infraestructura: billeteras y RPC |
| `hooks/useTx.ts` | 86 | Infraestructura: envío de transacciones e historial en localStorage |
| `lib/utils.ts` | 22 | Utilidades |
| `next.config.ts` | 24 | Workaround de webpack |

**Totales escritos a mano:** Solidity 814 LOC de producto + 133 de scripts; TS/TSX ≈ 1 700 LOC.

## 2. Grafo de dependencias (contratos)

```
DemoOnboarding ──► IdentityRegistry ◄── MMFShareToken ◄──┐
      │                   ▲                              │ (colateral)
      ├──► EuroStablecoinMock ◄──────────────┐           │
      └──► CollateralLendingPool ──► NAVOracle   (préstamo)
                    │  ▲                     │
                    └──┴─────────────────────┘
```

- El pool solo conoce interfaces (`IIdentityRegistry`, `INAVOracle`, `IERC20`), lo que permite sustituir el oráculo o el registro por ONCHAINID o Chainlink.
- `DemoOnboarding` depende de los tipos concretos y necesita 4 roles ajenos (AGENT ×2, MINTER, CREDIT).

## 3. Patrones detectados

| Patrón | Dónde |
|---|---|
| Control de acceso por roles (OZ AccessControl) | los 5 contratos de producto, con 9 roles distintos |
| Pausa de emergencia (OZ Pausable) | Pool, Token |
| Guarda de reentrada | Pool (7 funciones externas que mueven fondos) |
| Token restringido estilo ERC-3643 | `MMFShareToken._update` |
| Oráculo con heartbeat y cortacircuitos | `NAVOracle` |
| Devengo perezoso (lazy accrual) en cada operación | `CollateralLendingPool._accrue` |
| Vistas que simulan el devengo pendiente | `positionOf`, `healthFactor` |
| Lógica duplicada para presentar sin red | `web/src/lib/simulator.ts` |
| Configuración generada por script | `update-abi.sh` → `web/src/lib/contracts/*.ts` y `deployed-addresses.json` |

Estilo arquitectónico: dApp monolítica en tres capas (contratos, web estática y RPC público). No hay backend, base de datos ni CI.

## 4. Tests

| Suite | Tests | Tipo | Cubre |
|---|---|---|---|
| `Base.t.sol` | fixture | — | despliegue completo y actores `bank`, `treasury`, `client`, `outsider` |
| `CollateralLendingPool.t.sol` | 16 (1 fuzz de 256 ejecuciones) | unitarios e integración | pool y DemoOnboarding |
| `MMFShareToken.t.sol` | 8 | unitarios | token |
| `NAVOracle.t.sol` | 4 | unitarios | oráculo |
| **web** | **0** | — | — |

Resultado del 2026-12-13 con Foundry 1.3.5: **28/28 pasan**.
