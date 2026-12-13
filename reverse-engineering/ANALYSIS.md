# Análisis del código · reverse-engineer fase 3

> Generado: 2026-12-13. Las referencias `fichero:línea` son relativas a `web3/src/` o `web/src/`.

## 1. Entidades y estado on-chain

| Contrato | Estado | Ref. |
|---|---|---|
| IdentityRegistry | `mapping(address ⇒ Identity{verified, country:uint16 ISO-3166 num., investorType:uint8 (1 = profesional, 2 = contraparte elegible, 9 = infraestructura), expiresAt:uint64})` | `IdentityRegistry.sol:14`, `IIdentityRegistry.sol:9-14` |
| MMFShareToken | ERC-20 + `isFrozen[address]`, `identityRegistry` (mutable), `_forced` (bandera interna) | `MMFShareToken.sol:22-23,93` |
| NAVOracle | `nav` (18 dec.), `updatedAt`, `suspended`, `heartbeat`, `maxDeviationBps` | `NAVOracle.sol:20-25` |
| CollateralLendingPool | `Position{collateral, debt, feesOwed, creditLimit, lastAccrual}`, `RiskParams`, `FeeParams`, `treasury`, totales (`totalCollateral`, `totalDebt`, `totalInterestAccrued`, `totalOriginationFees`, `totalCustodyFees`) | `CollateralLendingPool.sol:45-77` |
| EuroStablecoinMock | ERC-20 «EURd» de 18 dec. + `lastFaucet[address]`; `FAUCET_AMOUNT = 1 000e18`, `FAUCET_COOLDOWN = 1 day` | `EuroStablecoinMock.sol:13-15` |
| DemoOnboarding | `enabled`, `onboarded[address]`, `admin` inmutable; constantes `DEMO_SHARES = 10 000e18`, `DEMO_EUR = 500e18`, `DEMO_CREDIT_LINE = 5 000e18`, `KYC_VALIDITY = 30 days`, país 724, tipo 1 | `DemoOnboarding.sol:22-36` |

## 2. Superficie externa (→ `spec/contracts.md`)

El detalle (firmas, rol requerido, modificadores, eventos y errores por contrato) se generará en `spec/contracts.md` (fase 6).

## 3. Máquina de estados detectada

El código no tiene un enum de estado. El estado de una posición se **deriva** de `(isVerified, creditLimit, collateral, debt+feesOwed, HF)`:

| Estado (SPEC) | Condición en el código |
|---|---|
| SinKYC | `!isVerified(a)` |
| Verificada | `isVerified ∧ creditLimit = 0 ∧ collateral = 0` |
| ConLinea | `creditLimit > 0 ∧ collateral = 0` (⚠ `feesOwed > 0` por la apertura ⇒ `HF = 0`) |
| Colateralizada | `collateral > 0 ∧ debt = 0` |
| Endeudada | `debt > 0 ∧ HF ≥ 1` |
| Liquidable | `HF < 1` |

Transiciones no recogidas en `estados-posicion.mmd`: `ConLinea → Liquidable` (solo con comisión de apertura y sin colateral; ver IR-01), y la posición abierta con KYC caducado, que queda bloqueada para el cliente pero sigue siendo liquidable (IR-02).

## 4. Reglas de negocio implícitas `[IMPLICIT-RULE]`

| ID | Regla | Ref. | Severidad |
|---|---|---|---|
| IR-01 | Una línea recién concedida genera `feesOwed` (apertura) aunque no haya colateral, así que `HF = 0`: la posición es «liquidable» antes de aportar nada. El panel web lo muestra como factor de salud 0,00 en rojo. | `CollateralLendingPool.sol:176-179,389-393` | MEDIUM |
| IR-02 | Si caduca el KYC (o se da de baja) con una posición abierta, el cliente no puede aportar, disponer ni retirar (`onlyVerified`), y el token rechaza devolverle BTMF. Sí puede devolver, y el banco puede liquidar. El colateral queda bloqueado hasta renovar el KYC. | `CollateralLendingPool.sol:107-110,224`, `MMFShareToken.sol:96` | HIGH |
| IR-03 | El pool necesita su propia identidad verificada (tipo 9) para custodiar BTMF. `Deploy.s.sol` la registra con caducidad de 365 días; al caducar, se bloquean **todas** las aportaciones y retiradas. | `Deploy.s.sol:74-75`, `MMFShareToken.sol:96-102` | HIGH |
| IR-04 | El interés se añade a `debt` en cada `_accrue` y el siguiente devengo se calcula sobre esa deuda: es **capitalización en cada interacción**, no interés simple puro. Solo coincide con el «simple» de SPEC si no hay interacciones intermedias. | `CollateralLendingPool.sol:347,362` | LOW |
| IR-05 | La custodia se devenga con `latestNAV()` **sin validar**, incluso con el oráculo suspendido o caducado. | `CollateralLendingPool.sol:343-364` | MEDIUM |
| IR-06 | `resume()` pone `updatedAt = now`: reanudar «refresca» un NAV antiguo sin publicar uno nuevo y reinicia el heartbeat. | `NAVOracle.sol:63-67` | MEDIUM |
| IR-07 | `forcedTransfer` ignora la pausa, la congelación y la verificación del origen, pero exige que el destino esté verificado. | `MMFShareToken.sol:67-74,95-105` | INFO (resuelve G-03) |
| IR-08 | `mint` funciona con el token en pausa. `burn` funciona en pausa, con el origen congelado o sin verificar. | `MMFShareToken.sol:95-98` | LOW |
| IR-09 | El token lo pausa `AGENT_ROLE`, no `GUARDIAN_ROLE` (el token no tiene rol de guardián). | `MMFShareToken.sol:76-82` | INFO (resuelve G-04) |
| IR-10 | La pausa del pool bloquea `depositCollateral`, `borrow` y `withdrawCollateral`, y **no** bloquea `repay`, `liquidate`, `setCreditLine` ni la liquidez. | `CollateralLendingPool.sol:196,207,224,230,251` | INFO (resuelve G-02) |
| IR-11 | `withdrawCollateral` exige que tras la retirada `obligations ≤ remaining × NAV × LTV`, y necesita NAV válido solo si hay obligaciones. | `CollateralLendingPool.sol:236-240` | INFO (resuelve G-01) |
| IR-12 | La liquidación necesita NAV válido (`getNAV`): con el oráculo suspendido **no se puede liquidar** hasta que el guardián reanude. | `CollateralLendingPool.sol:259` | MEDIUM |
| IR-13 | `liquidate` no comprueba el HF después de liquidar. INV-004 («vuelve a estar sana») solo se cumple si la caída es moderada; con HF muy bajo, el 50 % no basta. | `CollateralLendingPool.sol:251-277` | MEDIUM |
| IR-14 | Si `seized` agota el colateral y quedan obligaciones, solo se emite `BadDebt`: la deuda sigue en el balance sin cancelarse. | `CollateralLendingPool.sol:276` | MEDIUM |
| IR-15 | Límites de riesgo **más estrictos que SPEC**: `ltvBps > 0`, `liquidationBonusBps ≤ 1 000`, `1 000 ≤ closeFactorBps ≤ 10 000`. | `CollateralLendingPool.sol:396-401` | LOW |
| IR-16 | `setCreditLine` permite reducir el límite por debajo de la deuda (no fuerza devolución). Volver a subirlo después cobra de nuevo apertura sobre el aumento. | `CollateralLendingPool.sol:171-184` | LOW |
| IR-17 | `repay` lo puede hacer cualquiera por cuenta de otro (el pagador aporta los fondos). `type(uint256).max` significa «todo». Pagar a una posición vacía no revierte. | `CollateralLendingPool.sol:223-228` | INFO (resuelve G-09) |
| IR-18 | `borrow` revierte con `InsufficientLiquidity` si la caja del pool (`balanceOf`) no basta. | `CollateralLendingPool.sol:215-216` | INFO (resuelve G-06) |
| IR-19 | `withdrawLiquidity` solo permite retirar la caja ociosa, es decir, el saldo del pool. | `CollateralLendingPool.sol:163-168` | INFO |
| IR-20 | Al desplegar, **todos** los roles de los 4 contratos recaen en la misma clave `admin`. La separación de §5.3 no existe on-chain en la demo. | `Deploy.s.sol:46-56`, constructores | MEDIUM |
| IR-21 | `DemoOnboarding.onboard()` da KYC (ES, profesional, 30 días), 10 000 BTMF, 500 EURd y línea de 5 000 EURd (apertura de 10 EURd). Es una vez por dirección y el `admin` puede desactivarlo. Cualquiera puede darse de alta: **solo testnet**. | `DemoOnboarding.sol:59-72` | INFO (resuelve G-05) |
| IR-22 | El país y el tipo de inversor se guardan pero **ningún contrato los usa** en sus reglas. | `IdentityRegistry.sol:32` | INFO |
| IR-23 | `suspend()` (pausa manual del oráculo) no emite evento. | `NAVOracle.sol:70-72` | LOW |
| IR-24 | El grifo da 1 000 EURd por dirección cada 24 h; la primera vez siempre se permite. | `EuroStablecoinMock.sol:29-34` | INFO |

## 5. Deriva entre la simulación y el contrato (`web/src/lib/simulator.ts`, resuelve G-11)

| ID | Diferencia | Ref. sim. | Impacto |
|---|---|---|---|
| SD-01 | `sim.borrow` no comprueba KYC, pausa, caducidad del NAV ni liquidez (solo `oracleSuspended`). | `simulator.ts:112-119` | bajo (recorrido guiado) |
| SD-02 | `advanceDays` sube el NAV un 2,2 %/365 diario sin pasar por el oráculo, sin cortacircuitos y sin caducidad. | `simulator.ts:128-135` | bajo; es una simplificación didáctica |
| SD-03 | `publishNav` devenga **antes** de cambiar el NAV; el contrato aplica el NAV nuevo a todo el periodo pendiente en el siguiente `_accrue`. | `simulator.ts:137-139` | despreciable |
| SD-04 | `withdrawAll` exige deuda cero; el contrato permite retiradas parciales que mantengan el LTV. | `simulator.ts:190-197` | bajo |
| SD-05 | La simulación usa importes ×1 000 (10 M BTMF, línea de 5 M€, 100 000 € en billetera); `DemoOnboarding` usa 10 000 BTMF, línea de 5 000 y 500 EURd. Las cifras de la pestaña simulada y la on-chain no coinciden. | `simulator.ts:28` frente a `DemoOnboarding.sol:22-24` | MEDIUM en la presentación |
| SD-06 | El escenario de estrés amplía la línea con una comisión fija de `+6 000` que supone una línea previa de 5 M; no usa `originationFeeBps`. | `SimulatedDemo.tsx:120-123` | bajo |
| SD-07 | `healthFactor` devuelve `Infinity` sin obligaciones; el contrato devuelve `type(uint256).max` (la UI normaliza ambos con `healthLabel`). Ambos devuelven 0 con solo la comisión de apertura (IR-01). | `simulator.ts:60-61` | MEDIUM (lo ve el público) |

## 6. Parámetros duplicados en la web

- `config/contracts.ts:20-31` (`PILOT`) copia a mano los valores de `Deploy.s.sol:64-69`; la web no los lee de la cadena (`risk()`, `fees()`).
- `PositionPanel.tsx:25` fija `0.85` y `StressCompare.tsx:23` fija `CLOSE_FACTOR = 0.5`, en lugar de usar `PILOT`.
- `PILOT.navHeartbeatHours = 24` no se usa; la landing muestra «24 h» aunque en Amoy son 7 días.
- La landing dice que la apertura es «sobre el límite de la línea»; el contrato la cobra sobre el **aumento** del límite.

## 7. Infraestructura `[INFRASTRUCTURE]`

- **Errores:** errores personalizados de Solidity con parámetros. En la web, toasts con `shortMessage` de viem, que no decodifican los errores personalizados a texto en español.
- **Observabilidad:** eventos en todas las mutaciones salvo `NAVOracle.suspend` y `DemoOnboarding.setEnabled`. No hay indexador.
- **Estado del cliente:** historial de transacciones en `localStorage` (30 entradas); polling cada 8 s con `useReadContracts`.
- **Build:** `next build --webpack` (con opt-out de Turbopack) y `next.config.ts` con alias que anulan dependencias opcionales de RainbowKit.

## 8. Código muerto, deuda técnica y workarounds

| Marcador | Elemento | Ref. | Sev. |
|---|---|---|---|
| `[DEAD-CODE]` | `sim.advance()` no se usa (solo `advanceDays`) | `simulator.ts:121-125` | INFO |
| `[DEAD-CODE]` | `PILOT.navHeartbeatHours` no se lee | `config/contracts.ts:29` | INFO |
| `[TECH-DEBT]` | `npm run lint` declara `eslint`, pero no está instalado ni configurado; el `eslint-disable-line` de `SimulatedDemo.tsx:75` no tiene efecto | `package.json` | LOW |
| `[TECH-DEBT]` | Las fórmulas del pool están duplicadas en TS sin tests de paridad | `simulator.ts` | MEDIUM |
| `[TECH-DEBT]` | Constantes de riesgo duplicadas y fijadas a mano (§6) | varias | LOW |
| `[TECH-DEBT]` | El comentario dice «recorre los 9 pasos» y `STEPS` tiene 8 | `SimulatedDemo.tsx:62` | INFO |
| `[TECH-DEBT]` | Sin CI y sin tests de la web | — | MEDIUM |
| `[WORKAROUND]` | Alias de webpack a `false` para dependencias opcionales de RainbowKit/WalletConnect (`@x402/*`, async-storage) | `next.config.ts:4-21` | MEDIUM |
| `[WORKAROUND]` | `--webpack` en `dev` y `build` (no Turbopack) | `package.json` | LOW |
| `[WORKAROUND]` | Sin `projectId` real de WalletConnect se usa `"banco-tabula-demo"` y solo billeteras inyectadas | `lib/wagmi.ts:17-33` | LOW |
| `[WORKAROUND]` | Heartbeat de 7 días en Amoy para que el NAV no caduque durante la demo | `Deploy.s.sol:49` | LOW |
| `[ORPHAN]` | `StressCompare` (bitcoin frente al monetario) no tiene requisito en SPEC; usa parámetros «orientativos tipo Aave» y la sensibilidad supuesta `MMF_SENSITIVITY = 0.02` | `StressCompare.tsx:17,26` | LOW |
| `[ORPHAN]` | `utilizationBps()`, `totalInterestAccrued`, `totalOriginationFees` y `totalCustodyFees` no tienen requisito ni consumidor en la web | `CollateralLendingPool.sol:73-77,332` | INFO |
| `[ORPHAN]` | `NAVOracle.suspend()` y `setConfig()`, `MMFShareToken.setIdentityRegistry()` y `CollateralLendingPool.setTreasury()` no están en SPEC | varias | INFO |
