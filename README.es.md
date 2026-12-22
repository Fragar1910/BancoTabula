# Banco Tabula · Crédito 24/7 con un fondo monetario tokenizado como garantía

[English](README.md) · **Español**

> 🏆 **Premio al mejor proyecto** del Capstone *«DeFi e infraestructura on-chain institucional»* (MERGE Institute × Tritemius, diciembre de 2026).
> Banco Tabula es un banco ficticio que se usa para presentar un caso real.

**Demo en vivo:** [banco-tabula.vercel.app](https://banco-tabula.vercel.app/) · **Red:** Polygon Amoy testnet (chainId 80002) · **Stack:** Solidity 0.8.28, Foundry, OpenZeppelin 5, Next.js 16, wagmi, viem, RainbowKit

---

## El problema y la propuesta

Una tesorería de empresa tiene millones aparcados en un fondo monetario en euros. Si necesita liquidez un viernes a las 19:00, tiene que reembolsar el fondo y esperar al siguiente día hábil.

Banco Tabula permite a la tesorería **pignorar participaciones tokenizadas del fondo y recibir un préstamo en stablecoin euro en minutos, a cualquier hora y sin vender el fondo**. El fondo sigue rindiendo mientras garantiza el crédito, y el banco cobra diferencial, apertura y custodia en un pool permisionado que controla por completo (KYC, crédito y custodia) sobre una red pública.

El caso se eligió con una matriz de decisión (4,1 sobre 5, el único que el banco puede lanzar solo, sin consorcio) e incluye modelo de negocio, análisis de riesgos (MiCA, DORA, oráculo y liquidez) y un roadmap a 12 meses alineado con los planes del BCE para el colateral DLT en 2027.

## Arquitectura

![Arquitectura](specs/diagramas/arquitectura.png)

| Capa | Componentes |
|---|---|
| Capa de confianza fuera de cadena (banco) | Onboarding KYC/KYB, KYT y sanciones, riesgos y crédito, custodia MPC/HSM de las claves de rol |
| En cadena (Polygon PoS) | Registro de identidades, token restringido del fondo, oráculo NAV, pool de préstamo, stablecoin euro |
| Web (Vercel) | Landing, demo guiada (simulación en navegador y modo on-chain), página de arquitectura |

Más diagramas: [flujo del crédito](specs/diagramas/flujo-credito.png) · [ciclo de vida de una posición](specs/diagramas/estados-posicion.png) · especificación completa en [`specs/SPEC.md`](specs/SPEC.md).

## Contratos (`web3/`)

| Contrato | Qué hace |
|---|---|
| `IdentityRegistry` | Whitelist KYC/KYB con país, tipo de inversor y caducidad |
| `MMFShareToken` (BTMF) | ERC-20 restringido a titulares verificados, al estilo ERC-3643: `freeze`, `forcedTransfer`, `pause`, `mint`/`burn` del agente, `canTransfer` |
| `NAVOracle` | NAV con 18 decimales, caducidad (heartbeat) y cortacircuitos del 0,5 %; `resume()` del guardián |
| `CollateralLendingPool` | Líneas de crédito, colateral, préstamo, interés por segundo, comisiones, factor de salud y liquidación parcial |
| `EuroStablecoinMock` (EURd) | Euro de prueba con grifo diario (sustituye a EURe de Monerium) |
| `demo/DemoOnboarding` | Alta en un clic para visitantes de la demo (revierte en mainnet) |

**Parámetros de riesgo:** LTV 80 %, umbral de liquidación 85 %, bonus 2 %, close factor 50 %, tipo 2,0 % de coste de fondos + 1,5 % de diferencial, apertura 0,20 %, custodia 0,05 %.
**Seguridad:** AccessControl de OpenZeppelin con siete roles separados, ReentrancyGuard, Pausable, límites en los setters de parámetros e invariantes cubiertos por tests unitarios y fuzz (por ejemplo, ningún préstamo deja una posición por encima del 80 % de LTV y no se presta contra un NAV caducado o suspendido).

### Desplegado en Polygon Amoy (verificado)

| Contrato | Dirección |
|---|---|
| IdentityRegistry | _ADDR_identityRegistry_ |
| MMFShareToken (BTMF) | _ADDR_fundToken_ |
| EuroStablecoinMock (EURd) | _ADDR_eurToken_ |
| NAVOracle | _ADDR_navOracle_ |
| CollateralLendingPool | _ADDR_lendingPool_ |
| DemoOnboarding | _ADDR_demoOnboarding_ |

## Cómo ejecutarlo

```bash
# Contratos: compilar y probar (31 tests, fuzz incluido)
cd web3
forge build
forge test -vv

# Red local + web
./anvil-local.sh            # terminal 1: arranca Anvil, despliega y conecta la web a la red 31337
cd ../web && npm install && npm run dev   # terminal 2: http://localhost:3000
```

Despliegue en Amoy: `cp web3/.env.example web3/.env`, rellena una clave **solo de testnet** y una API key de Etherscan, y ejecuta `./web3/deploy-amoy.sh` (comprueba el saldo, despliega, verifica y actualiza `web/src/config/deployed-addresses.json`).

## Mapa del repositorio

| Carpeta | Contenido |
|---|---|
| `web3/` | Proyecto Foundry: contratos, tests y scripts de despliegue |
| `web/` | Frontend Next.js (desplegado en Vercel, Root Directory `web`) |
| `specs/` | Especificación y diagramas (Mermaid, SVG, PNG) |
| `requirements/`, `spec/`, `plan/`, `task/`, `test/` | Artefactos de desarrollo guiado por especificaciones, con trazabilidad de requisito a test |

## Alcance y limitaciones

Es una demo en testnet, no código de producción, y no está auditada. El diseño de producción sustituye EURd por EURe de Monerium, BTMF por un fondo tokenizado real y la whitelist simplificada por ERC-3643 completo (ONCHAINID, ModularCompliance), y añade NAV de varias fuentes, timelock en los cambios de parámetros y auditorías externas.

## Autor

Francisco Hipólito García Martínez · [GitHub](https://github.com/Fragar1910)
Proyecto de equipo del capstone; este repositorio recoge mi estrategia de tokenización, la especificación y la demo on-chain.

Licencia: MIT
