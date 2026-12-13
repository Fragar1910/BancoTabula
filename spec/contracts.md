# Contratos de interfaz (on-chain) · Banco Tabula

> Generado por `sdd:reverse-engineer` el 2026-12-13 desde `web3/src/**`. [INFERRED: extraído del código]
> Cierra la laguna G-12 del import. Las «APIs» del sistema son las funciones externas de los contratos; no hay API HTTP.
> Unidades: importes en wei (18 decimales) de EURd o BTMF; NAV en EUR × 1e18; bps sobre 10 000; HF en 1e18 (1e18 = 1,0).

## 1. IdentityRegistry (`IdentityRegistry.sol`, implementa `IIdentityRegistry`)

| Función | Acceso | Efecto / retorno | Errores | Eventos | REQ |
|---|---|---|---|---|---|
| `registerIdentity(address account, uint16 country, uint8 investorType, uint64 expiresAt)` | `AGENT_ROLE` | Alta o sobrescritura de la identidad (`verified = true`) | `ZeroAddress`, `InvalidExpiry` (expiresAt ≤ now), `AccessControlUnauthorizedAccount` | `IdentityRegistered(account, country, investorType, expiresAt)` | REQ-KYC-001, REQ-KYC-004 |
| `removeIdentity(address account)` | `AGENT_ROLE` | Borra la identidad | — | `IdentityRemoved(account)` | REQ-KYC-003 |
| `isVerified(address) → bool` | view | `verified ∧ expiresAt > now` | — | — | REQ-KYC-002 |
| `identityOf(address) → Identity` | view | struct `{verified, country, investorType, expiresAt}` | — | — | — |

Constructor: `(admin)` concede `DEFAULT_ADMIN_ROLE` y `AGENT_ROLE` a `admin`.
Valores de `investorType`: 1 = cliente profesional, 2 = contraparte elegible, 9 = infraestructura. País: ISO 3166-1 numérico (724 = ES).

## 2. MMFShareToken · BTMF (`MMFShareToken.sol`, ERC-20 de OpenZeppelin)

| Función | Acceso | Efecto | Errores | Eventos | REQ |
|---|---|---|---|---|---|
| `transfer` / `transferFrom` (ERC-20) | titular / aprobado | Mueve participaciones | `EnforcedPause`, `AccountFrozen(from \| to)`, `NotVerified(from \| to)`, ERC-20 | `Transfer` | REQ-TOKEN-001/003/005/007 |
| `mint(address to, uint256 amount)` | `AGENT_ROLE` | Emite (también con el token en pausa) | `NotVerified(to)` | `Transfer` | REQ-TOKEN-002/008 |
| `burn(address from, uint256 amount)` | `AGENT_ROLE` | Amortiza (sin comprobar pausa, congelación ni KYC) | ERC-20 | `Transfer` | REQ-TOKEN-002/008 |
| `setAddressFrozen(address, bool)` | `AGENT_ROLE` | Congela o descongela | — | `AddressFrozen(account, frozen, agent)` | REQ-TOKEN-003 |
| `forcedTransfer(address from, address to, uint256)` | `AGENT_ROLE` | Transfiere ignorando pausa, congelación y KYC del origen | `NotVerified(to)` | `Transfer`, `ForcedTransfer(from, to, amount, agent)` | REQ-TOKEN-004/007 |
| `pause()` / `unpause()` | `AGENT_ROLE` | Pausa las transferencias ordinarias | `EnforcedPause` / `ExpectedPause` | `Paused` / `Unpaused` | REQ-TOKEN-005, REQ-OPS-004 |
| `setIdentityRegistry(IIdentityRegistry)` | `DEFAULT_ADMIN_ROLE` | Sustituye el registro | `ZeroAddress` | `IdentityRegistryUpdated` | REQ-TOKEN-009 |
| `canTransfer(from, to, amount) → bool` | view | `!paused ∧ !frozen(from, to) ∧ verified(from, to) ∧ balance ≥ amount` | — | — | REQ-TOKEN-006 |
| `isFrozen(address) → bool`, `identityRegistry()` | view | — | — | — | — |

Constructor: `(name, symbol, admin, registry)`. En el despliegue: «Banco Tabula Monetario FI (tokenizado)», «BTMF».

## 3. NAVOracle (`NAVOracle.sol`, implementa `INAVOracle`)

| Función | Acceso | Efecto | Errores | Eventos | REQ |
|---|---|---|---|---|---|
| `updateNAV(uint256 newNav)` | `PUBLISHER_ROLE` | Guarda el NAV y `updatedAt = now`; si la desviación es mayor que `maxDeviationBps`, `suspended = true` | `ZeroNAV` | `NAVUpdated(nav, prev, ts, publisher)`, `CircuitBreakerTripped(newNav, prev, deviationBps)` | REQ-ORACLE-001/003/009/012 |
| `resume()` | `GUARDIAN_ROLE` | `suspended = false`; no altera `updatedAt`, así que un NAV caducado sigue revirtiendo hasta un nuevo `updateNAV` (REQ-ORACLE-005; corregido en TASK-DEF-001) | — | `OracleResumed(nav, guardian)` | REQ-ORACLE-005 |
| `suspend()` | `GUARDIAN_ROLE` | `suspended = true` | — | **ninguno** | REQ-ORACLE-007 |
| `setConfig(uint64 heartbeat, uint16 maxDeviationBps)` | `DEFAULT_ADMIN_ROLE` | Cambia la configuración | `InvalidConfig` (0 o > 10 000) | `ConfigUpdated` | REQ-ORACLE-008 |
| `getNAV() → uint256` | view | NAV validado | `OracleSuspended`, `StaleNAV(updatedAt, heartbeat)` | — | REQ-ORACLE-002/004 |
| `latestNAV() → (nav, updatedAt, suspended)` | view | Sin validar; **no usar para decisiones de riesgo** | — | — | REQ-ORACLE-011 |

Constructor: `(admin, initialNav, heartbeat, maxDeviationBps)`; revierte con `ZeroNAV` o `InvalidConfig`. Despliegue: NAV 1e18, heartbeat 7 días (testnet de la demo: Sepolia o Amoy) o 24 h (piloto) (REQ-ORACLE-006), desviación 50 bps.

## 4. CollateralLendingPool (`CollateralLendingPool.sol`)

### 4.1 Funciones del banco
| Función | Acceso | Mod. | Efecto | Errores | Eventos | REQ |
|---|---|---|---|---|---|---|
| `setRiskParams(RiskParams)` | `RISK_ROLE` | — | Valida y fija. **Especificado:** con preaviso vía timelock de 48 h antes de la fecha efectiva (ADR-010, REQ-RISK-007). ⚠ La implementación actual aplica el cambio al instante → CR-003 | `InvalidParams` | `RiskParamsUpdated` | REQ-RISK-001/002/005 |
| `setFeeParams(FeeParams)` | `RISK_ROLE` | — | Valida y fija. **Especificado:** el nuevo tipo solo rige desde su fecha efectiva; el devengo previo usa el tipo anterior (INV-011, ADR-010, REQ-RISK-006). ⚠ La implementación actual no devenga las posiciones antes del cambio → CR-003 | `InvalidParams` | `FeeParamsUpdated` | REQ-RISK-001/003 |
| `setTreasury(address)` | `DEFAULT_ADMIN_ROLE` | — | Cambia el destino de las comisiones | `ZeroAddress` | `TreasuryUpdated` | REQ-CREDIT-015 |
| `supplyLiquidity(uint256)` | `LENDER_ROLE` | nonReentrant | `transferFrom` de EUR al pool | `ZeroAmount` | `LiquiditySupplied` | REQ-CREDIT-009 |
| `withdrawLiquidity(uint256, address to)` | `LENDER_ROLE` | nonReentrant | Retira caja ociosa | `InsufficientLiquidity(req, avail)` | `LiquidityWithdrawn` | REQ-CREDIT-009 |
| `setCreditLine(address borrower, uint256 limit)` | `CREDIT_ROLE` | — | Devenga; si `limit > actual`, `feesOwed += Δ × originationFeeBps`; fija el límite | `NotVerified(borrower)` | `CreditLineSet(borrower, limit, fee)` | REQ-CREDIT-001, REQ-FEE-003, REQ-CREDIT-018 |
| `pause()` / `unpause()` | `GUARDIAN_ROLE` | — | Pausa aportar, disponer y retirar | `EnforcedPause` / `ExpectedPause` | `Paused` / `Unpaused` | REQ-OPS-001/003 |
| `liquidate(address borrower, uint256 repayAmount) → seized` | `LIQUIDATOR_ROLE` | nonReentrant (**no** whenNotPaused) | Devenga; exige HF < 1 con `getNAV`; paga `min(repayAmount, obligations × closeFactor)`; recibe `min(paid × (1 + bonus) / NAV, collateral)` | `PositionHealthy(hf)`, `ZeroAmount`, `OracleSuspended`, `StaleNAV`. Nota: el bonus se aplica sobre el total pagado (comisiones + deuda); política de negocio pendiente (AUDIT IMP-002, deferred) | `Repaid`, `Liquidated(borrower, liquidator, repaid, seized, nav)`, `BadDebt(borrower, remaining)` | REQ-LIQ-001…009 |

### 4.2 Funciones del cliente

Todas las funciones con importe revierten con `ZeroAmount` si el importe es 0 (REQ-CREDIT-014).

| Función | Acceso | Mod. | Efecto | Errores | Eventos | REQ |
|---|---|---|---|---|---|---|
| `depositCollateral(uint256 shares)` | verificado | whenNotPaused, nonReentrant | Devenga; `collateral += shares`; `transferFrom` de BTMF | `NotVerified`, `ZeroAmount`, `EnforcedPause`, errores del token | `CollateralDeposited` | REQ-CREDIT-002, REQ-OPS-003 |
| `borrow(uint256 amount)` | verificado | whenNotPaused, nonReentrant | Devenga; comprueba línea, LTV (con `getNAV`) y liquidez; transfiere EUR | `CreditLimitExceeded(newDebt, limit)`, `LTVExceeded(obligations, max)`, `InsufficientLiquidity`, `OracleSuspended`, `StaleNAV` | `Borrowed` | REQ-CREDIT-004/005/006/012 |
| `repay(address borrower, uint256 amount) → paid` | **cualquiera** | nonReentrant (no whenNotPaused) | Devenga; paga primero comisiones (→ treasury) y después deuda (→ pool); `max` = todo | `ZeroAmount`, errores de ERC-20 | `Repaid(payer, borrower, feesPaid, debtPaid)` | REQ-CREDIT-007/013 |
| `withdrawCollateral(uint256 shares)` | verificado | whenNotPaused, nonReentrant | Devenga; si hay obligaciones, comprueba el LTV del restante (con `getNAV`); transfiere BTMF | `InsufficientCollateral`, `LTVExceeded`, `OracleSuspended`, `StaleNAV` | `CollateralWithdrawn` | REQ-CREDIT-008/011 |

### 4.3 Vistas
| Función | Retorno | REQ |
|---|---|---|
| `positionOf(address) → PositionView{collateral, collateralValue, debt, feesOwed, creditLimit, maxBorrow, availableToBorrow, healthFactor, nav}` | Incluye el devengo pendiente; valora con `latestNAV` | REQ-CREDIT-016 |
| `healthFactor(address) → uint256` | 1e18 = 1,0; `type(uint256).max` si no hay obligaciones | REQ-LIQ-001 |
| `borrowRateBps()` | `referenceRateBps + spreadBps` | REQ-FEE-001 |
| `availableLiquidity()` | `loanToken.balanceOf(pool)` | REQ-CREDIT-009 |
| `utilizationBps()` | `totalDebt × 10 000 / (totalDebt + caja)` | REQ-CREDIT-017 |
| `risk()`, `fees()`, `treasury()`, `totalCollateral()`, `totalDebt()`, `totalInterestAccrued()`, `totalOriginationFees()`, `totalCustodyFees()`, `collateralToken()`, `loanToken()`, `oracle()`, `identityRegistry()` | getters públicos | REQ-CREDIT-017 |

Constructor: `(admin, collateralToken, loanToken, oracle, registry, treasury, RiskParams, FeeParams)`; revierte con `ZeroAddress` o `InvalidParams`. Concede los 6 roles a `admin`.

### 4.4 Validación de parámetros
- `RiskParams`: `0 < ltv < threshold < 10 000`, `bonus ≤ 1 000`, `1 000 ≤ closeFactor ≤ 10 000`, `threshold × (10 000 + bonus) / 10 000 < 10 000`.
- `FeeParams`: `referenceRate ≤ 2 000`, `spread ≤ 1 000`, `origination ≤ 200`, `custody ≤ 100`.

## 5. EuroStablecoinMock · EURd (`EuroStablecoinMock.sol`, solo testnet)

| Función | Acceso | Efecto | Errores | REQ |
|---|---|---|---|---|
| `mint(address, uint256)` | `MINTER_ROLE` | Emite | — | — |
| `faucet()` | cualquiera | +1 000 EURd; cooldown de 24 h por dirección | `FaucetCooldown(availableAt)` | REQ-DEMO-001/005 |

## 6. DemoOnboarding (`demo/DemoOnboarding.sol`, solo testnet)

| Función | Acceso | Efecto | Errores | Eventos | REQ |
|---|---|---|---|---|---|
| `onboard()` | cualquiera, una vez | KYC (724, tipo 1, 30 días) + 10 000 BTMF + 500 EURd + línea de 5 000 | `DemoDisabled`, `AlreadyOnboarded` | `Onboarded(client, shares, creditLine)` | REQ-DEMO-002/003 |
| `setEnabled(bool)` | `admin` (inmutable) | Activa o desactiva | `NotAdmin` | **ninguno** | REQ-DEMO-004 |

Necesita: `AGENT_ROLE` en IdentityRegistry y MMFShareToken, `MINTER_ROLE` en EURd y `CREDIT_ROLE` en el pool (los concede `Deploy.s.sol:80-83`).

## 7. Matriz de roles efectiva (REQ-OPS-002, REQ-OPS-005)

| Rol | Contrato | Funciones | Titular en el despliegue |
|---|---|---|---|
| `DEFAULT_ADMIN_ROLE` | los 5 | gestión de roles, `setTreasury`, `setConfig`, `setIdentityRegistry` | deployer |
| `AGENT_ROLE` | Registry, Token | registro y baja de identidades; mint, burn, freeze, forcedTransfer, pause del token | deployer + DemoOnboarding |
| `PUBLISHER_ROLE` | Oracle | `updateNAV` | deployer |
| `GUARDIAN_ROLE` | Oracle, Pool | `resume`, `suspend`; `pause`/`unpause` del pool; **rescate del colateral sin KYC** (planned: REQ-CREDIT-020, CR-004) | deployer |
| `CREDIT_ROLE` | Pool | `setCreditLine` | deployer + DemoOnboarding |
| `RISK_ROLE` | Pool | `setRiskParams`, `setFeeParams` | deployer |
| `LENDER_ROLE` | Pool | liquidez | deployer |
| `LIQUIDATOR_ROLE` | Pool | `liquidate` | deployer |
| `MINTER_ROLE` | EURd | `mint` | deployer + DemoOnboarding |
