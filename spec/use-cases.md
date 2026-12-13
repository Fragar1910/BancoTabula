# Casos de uso · Banco Tabula

> Generado por `sdd:import` el 2026-12-13 desde `specs/SPEC.md` §5-6 y `specs/diagramas/flujo-credito.mmd`. [IMPORTED]
> Los flujos alternativos que estaban *(pendiente)* se han completado con `reverse-engineer` (2026-12-13) a partir del código; los errores corresponden a `spec/contracts.md`.

## UC-001 Registrar identidad (KYC/KYB)
- **Actor:** Onboarding KYC (`AGENT_ROLE`)
- **Precondición:** el cliente ha superado el KYB fuera de cadena.
- **Flujo principal:** 1. El agente llama a `registerIdentity(empresa, país, tipo, caducidad)`. 2. El registro guarda la identidad. 3. `isVerified(empresa)` pasa a ser verdadero.
- **Alternativos:** A1. El llamante no tiene `AGENT_ROLE` → `AccessControlUnauthorizedAccount`. A1b. `expiresAt ≤ now` → `InvalidExpiry` (REQ-KYC-004). A2. Baja con `removeIdentity` → la empresa deja de estar verificada (REQ-KYC-003).
- **Postcondición:** la empresa puede recibir BTMF y operar con el pool hasta la caducidad.
- **Requisitos:** REQ-KYC-001, REQ-KYC-002, REQ-KYC-003, REQ-KYC-004, REQ-KYC-005, REQ-KYC-006 · **Origen:** flujo-credito.mmd paso 1

## UC-002 Conceder línea de crédito
- **Actor:** Admisión de riesgos (`CREDIT_ROLE`)
- **Precondición:** la empresa está verificada.
- **Flujo principal:** 1. `setCreditLine(empresa, 5 M€)`. 2. El pool registra el límite. 3. Si el límite aumenta, se devenga la comisión de apertura del 0,20 % sobre el aumento.
- **Alternativos:** A1. Empresa no verificada → se rechaza (INV-001).
- **Postcondición:** la posición está en estado `ConLinea`.
- **Requisitos:** REQ-CREDIT-001, REQ-FEE-003 · **Origen:** flujo-credito.mmd paso 2

## UC-003 Aportar colateral
- **Actor:** Prestatario (tesorería de empresa)
- **Precondición:** la empresa está verificada, tiene línea y tiene saldo BTMF.
- **Flujo principal:** 1. `approve(pool)` en BTMF. 2. `depositCollateral(10 M)`. 3. El pool comprueba `isVerified`. 4. `transferFrom(empresa → pool)`, y el token comprueba la whitelist.
- **Alternativos:** A1. No verificada → se rechaza. A2. Pool en pausa → `EnforcedPause` (REQ-OPS-003, resuelve G-02).
- **Postcondición:** la posición está en estado `Colateralizada`.
- **Requisitos:** REQ-CREDIT-002, REQ-TOKEN-001, REQ-CREDIT-010 · **Origen:** flujo-credito.mmd pasos 3-7

## UC-004 Disponer préstamo
- **Actor:** Prestatario (tesorería de empresa)
- **Precondición:** la posición está colateralizada y el NAV está vigente.
- **Flujo principal:** 1. `borrow(2 M)`. 2. `getNAV()`. 3. Comprobación de `debt + feesOwed ≤ 80 %` del valor y `debt ≤ línea`. 4. Transferencia de EUR del pool a la empresa.
- **Alternativos:** A1. NAV caducado o suspendido → revierte (INV-003). A2. Se supera el LTV → revierte. A3. Se supera la línea → revierte. A4. Pool en pausa → revierte (INV-006). A5. Liquidez insuficiente → `InsufficientLiquidity` (REQ-CREDIT-012, resuelve G-06).
- **Postcondición:** la posición está en estado `Endeudada` y se cumple INV-002.
- **Requisitos:** REQ-CREDIT-003…006, REQ-OPS-001 · **Origen:** flujo-credito.mmd pasos 8-12

## UC-005 Devengar intereses y custodia
- **Actor:** sistema (por tiempo)
- **Flujo principal:** con cada operación sobre la posición se devenga el interés del 3,5 % anual sobre la deuda y la custodia del 0,05 % anual sobre el valor del colateral.
- **Alternativos:** A1. Intervalo sin obligaciones ni colateral → no devenga. A2. Custodia valorada con `latestNAV` sin validar (REQ-FEE-006).
- **Requisitos:** REQ-FEE-001, REQ-FEE-002, REQ-FEE-005, REQ-FEE-006, REQ-FEE-007 · **Origen:** flujo-credito.mmd (nota) · SPEC.md:L67-68

## UC-006 Devolver
- **Actor:** Prestatario o cualquier tercero que pague por él (REQ-CREDIT-013, resuelve G-09)
- **Flujo principal:** 1. `repay(máx.)`. 2. Las comisiones van a la cuenta de comisiones (`treasury`). 3. La deuda vuelve al pool.
- **Alternativos:** A1. Pool en pausa → se acepta igualmente (INV-006).
- **Postcondición:** con devolución total la posición vuelve a `Colateralizada`.
- **Requisitos:** REQ-CREDIT-007, REQ-FEE-004, REQ-OPS-001 · **Origen:** flujo-credito.mmd rama «Lunes»

## UC-007 Retirar colateral
- **Actor:** Prestatario (tesorería de empresa)
- **Flujo principal:** 1. `withdrawCollateral(10 M)`. 2. El pool devuelve las participaciones BTMF.
- **Alternativos:** A1. Con obligaciones > 0 y NAV caducado o suspendido → revierte (`OracleSuspended` / `StaleNAV`); sin obligaciones, la retirada procede sin consultar el oráculo (INV-003, AUDIT CON-001). A2. Pool en pausa → revierte. A3. La retirada dejaría el LTV > 80 % → `LTVExceeded` (REQ-CREDIT-011, resuelve G-01). A4. Cliente sin KYC vigente → `NotVerified`: el colateral queda bloqueado (REQ-CREDIT-019, IR-02). Salida: renovar el KYC, o bien el rescate de UC-016 si no hay obligaciones.
- **Postcondición:** la posición está en estado `ConLinea`.
- **Requisitos:** REQ-CREDIT-006, REQ-CREDIT-008 · **Origen:** flujo-credito.mmd rama «Lunes»

## UC-008 Liquidar posición
- **Actor:** Tesorería del banco (`LIQUIDATOR_ROLE`)
- **Precondición:** HF < 1 (deuda > 85 % del valor).
- **Flujo principal:** 1. `liquidate(empresa, importe ≤ 50 %)`. 2. El banco paga en EUR. 3. Recibe `pagado × 1,02 / NAV` en BTMF.
- **Alternativos:** A1. HF ≥ 1 → revierte. A2. Sin rol → revierte. A3. El colateral se agota → se emite `BadDebt` y la deuda restante sigue en la posición (REQ-LIQ-007, resuelve G-07). A4. Oráculo suspendido o caducado → revierte; antes hay que reanudar (REQ-LIQ-006).
- **Postcondición:** si el HF previo es ≥ h\* = 0,9335, entonces HF ≥ 1 (INV-004); si no, la posición sigue Liquidable (liquidaciones sucesivas) o termina Incobrable (A3). *(AUDIT CON-003)*
- **Requisitos:** REQ-LIQ-001…005 · **Origen:** flujo-credito.mmd rama `alt`

## UC-009 Publicar NAV diario
- **Actor:** Gestora (`PUBLISHER_ROLE`)
- **Flujo principal:** 1. Publica el NAV con 18 decimales. 2. Si el salto es ≤ 0,5 %, se acepta y se renueva la caducidad.
- **Alternativos:** A1. Salto > 0,5 % → el oráculo se suspende y emite `CircuitBreakerTripped`. A2. Sin rol → revierte.
- **Requisitos:** REQ-ORACLE-001…003 · **Origen:** arquitectura.mmd · SPEC.md:L130 (`PublishNAV.s.sol`)

## UC-010 Reanudar oráculo tras el cortacircuitos
- **Actor:** Riesgos (`GUARDIAN_ROLE`)
- **Flujo principal:** 1. Revisión humana del salto. 2. `resume()`. 3. `getNAV()` vuelve a responder si el NAV no está caducado (CON-002).
- **Pendiente:** tiempo máximo de reacción del guardián y escalado si se supera (AUDIT AMB-003, deferred). Mientras dure la revisión no se presta, no se retira con obligaciones ni se liquida.
- **Requisitos:** REQ-ORACLE-004, REQ-ORACLE-005 · **Origen:** flujo-credito.mmd

## UC-011 Pausa de emergencia
- **Actor:** Riesgos (`GUARDIAN_ROLE`) en el pool; agente (`AGENT_ROLE`) en el token (REQ-OPS-004, resuelve G-04)
- **Flujo principal:** 1. `pause()`. 2. Quedan bloqueados `depositCollateral`, `borrow` y `withdrawCollateral`, y las transferencias ordinarias del token. 3. `repay` y `liquidate` siguen disponibles; `mint`, `burn` y `forcedTransfer` del token también (REQ-LIQ-008, REQ-TOKEN-008). 4. `unpause()`.
- **Requisitos:** REQ-OPS-001, REQ-TOKEN-005, REQ-NFR-CMP-002

## UC-012 Demo on-chain para visitantes
- **Actor:** Visitante con billetera (Sepolia, Amoy o Anvil, según `deployed-addresses.json`; ADR-013)
- **Precondición:** contratos desplegados (direcciones distintas de cero), billetera con gas (POL) en la red de los contratos y web publicada (REQ-WEB-006).
- **Flujo principal:** 1. Conecta la billetera (RainbowKit). 2. Alta exprés (`DemoOnboarding.onboard`). 3. Grifo de EURd. 4. Aportar (con `approve` previo si hace falta, REQ-WEB-009) → disponer → devolver todo (con `approve` de EURd) → retirar. 5. La web refresca `positionOf`, los saldos y el NAV cada 8 s; cada transacción queda en el historial con enlace al explorador (REQ-WEB-008).
- **Alternativos:** A1. Contratos no desplegados → la pestaña muestra instrucciones de despliegue (REQ-WEB-010). A2. Red distinta → la web ofrece cambiar de red (REQ-WEB-010). A3. Firma rechazada o transacción revertida → toast de error y registro en el historial. A4. Sin POL → enlace al faucet de Polygon. A5. Grifo en cooldown → `FaucetCooldown` (REQ-DEMO-005). A6. Visitante ya dado de alta → `AlreadyOnboarded`. A7. Tras el alta y antes de aportar, HF = 0 por la comisión de apertura (REQ-FEE-007; F-01).
- **Postcondición:** el visitante ha recorrido el ciclo completo y la posición queda sin obligaciones.
- **Requisitos:** REQ-DEMO-001…005, REQ-WEB-003…006, REQ-WEB-008…010 · **Origen:** SPEC.md:L101 · *(AUDIT INC-003)*

## UC-013 Demo automática simulada
- **Actor:** Presentador o visitante (sin billetera)
- **Precondición:** ninguna (no necesita red).
- **Flujo principal:** 1. Abre `/demo` y elige «Simulación guiada». 2. Pulsa «Demo automática». 3. Los 8 pasos se ejecutan cada 2,5 s (REQ-WEB-011). 4. El panel y el registro de eventos muestran la posición y los ingresos del banco.
- **Alternativos:** A1. Un paso falla (p. ej. supera el LTV) → la demo automática se detiene. A2. Ejecución manual paso a paso. A3. Escenario opcional de liquidación fuera del recorrido principal (REQ-WEB-011). A4. «Reiniciar» → estado inicial.
- **Postcondición:** ciclo completo simulado con importes ×1 000 respecto a la demo on-chain (REQ-WEB-002).
- **Requisitos:** REQ-WEB-001, REQ-WEB-002, REQ-WEB-011 · **Origen:** SPEC.md:L99-100 · *(AUDIT INC-003)*

## UC-014 Comparar el estrés bitcoin frente al monetario [INFERRED]
- **Actor:** Presentador o visitante
- **Precondición:** ninguna.
- **Flujo principal:** 1. Abre `/demo` (pestaña por defecto). 2. Elige la caída del mercado (preset o deslizador) y el LTV inicial. 3. La web compara el HF, la liquidación y la penalización con colateral bitcoin (parámetros orientativos tipo Aave) y con el monetario (parámetros del piloto, sensibilidad 1/50).
- **Alternativos:** A1. «Misma caída» activado → el monetario sufre la misma caída que bitcoin (sin el factor 1/50).
- **Postcondición:** ninguna (solo visualización).
- **Supuestos:** los parámetros de bitcoin, el factor 1/50 y el preset «Dic. 2026: −28 % en 7 días» son **hipótesis sin fuente** (AUDIT AMB-005, deferred).
- **Requisitos:** REQ-WEB-007 · **Código:** `web/src/components/demo/StressCompare.tsx` · *(AUDIT INC-003)*

## UC-015 Gestión operativa del banco [INFERRED]
Un flujo por actor *(AUDIT INC-003)*. Precondición común: el llamante tiene el rol indicado; si no, la operación revierte con `AccessControlUnauthorizedAccount`.

| Actor | Flujo principal | Alternativos | Postcondición | REQ |
|---|---|---|---|---|
| Tesorería del banco (`LENDER_ROLE`) | `supplyLiquidity(x)` / `withdrawLiquidity(x, to)` | x = 0 → `ZeroAmount`; x > caja → `InsufficientLiquidity` | caja del pool ± x | REQ-CREDIT-009, REQ-CREDIT-014 |
| Comité de riesgos (`RISK_ROLE`) | `setRiskParams` / `setFeeParams` con preaviso (ADR-010) | fuera de límites → `InvalidParams` | parámetros vigentes desde la fecha efectiva (INV-011) | REQ-RISK-001…005 |
| Administrador (`DEFAULT_ADMIN_ROLE`) | `setTreasury`, `setConfig` del oráculo, `setIdentityRegistry` del token | dirección cero → `ZeroAddress`; configuración inválida → `InvalidConfig` | configuración actualizada, con evento | REQ-CREDIT-015, REQ-ORACLE-008, REQ-TOKEN-009 |
| Guardián (`GUARDIAN_ROLE`) | `suspend()` manual del oráculo | — | oráculo suspendido (sin evento, REQ-ORACLE-007) | REQ-ORACLE-007 |
| Agente (`AGENT_ROLE`) | `setAddressFrozen`, `forcedTransfer`, `pause` del token | destino de `forcedTransfer` no verificado → `NotVerified` | estado del token actualizado | REQ-TOKEN-003/004, REQ-OPS-004 |

## UC-016 Rescate del colateral de un prestatario sin KYC *(AUDIT SIL-001)*
- **Actor:** Guardián (`GUARDIAN_ROLE`), en coordinación con el agente, que designa la dirección de destino (REQ-CREDIT-020, decisión Q-001)
- **Precondición:** `!isVerified(prestatario)` ∧ obligaciones = 0 ∧ `collateral > 0`; el agente ha designado una dirección de destino verificada (el propio prestatario tras regularizar su situación, o una cuenta de custodia del banco).
- **Flujo principal:** 1. El rol autorizado solicita liberar el colateral de la posición. 2. Se comprueba que no hay obligaciones. 3. Las participaciones salen del pool hacia la dirección designada. 4. `position.collateral` y `totalCollateral` se reducen en la misma cantidad (INV-007).
- **Alternativos:** A1. Obligaciones > 0 → se rechaza; solo caben `repay` (UC-006) o `liquidate` (UC-008). A2. Destino no verificado → se rechaza (INV-010). A3. Llamante sin `GUARDIAN_ROLE` → se rechaza.
- **Postcondición:** posición sin colateral ni obligaciones (estado SinKYC).
- **Nota:** `forcedTransfer` del token desde el pool **no** cumple la postcondición, porque descuadraría INV-007. El mecanismo está pendiente de **CR-004**.
- **Requisitos:** REQ-CREDIT-019, REQ-CREDIT-020
