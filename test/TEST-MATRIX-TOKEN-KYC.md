# Matriz de pruebas · Token BTMF e identidad

> reverse-engineer, 2026-12-13.

| # | Operación | from | to | Estado | Esperado | Test |
|---|---|---|---|---|---|---|
| T1 | transfer | verificado | verificado | normal | OK | ✅ `test_TransferBetweenVerified` |
| T2 | transfer | verificado | no verificado | normal | `NotVerified(to)` | ✅ `test_RevertWhen_ReceiverNotVerified` |
| T3 | transfer | KYC caducado | verificado | normal | `NotVerified` (el primer verificado que falla es el de `to`, el banco, también caducado) | ✅ `test_RevertWhen_KYCExpired` |
| T4 | transfer | congelado | verificado | normal | `AccountFrozen(from)` | ✅ `test_FreezeBlocksTransfers` |
| T5 | transfer | verificado | congelado | normal | `AccountFrozen(to)` | ⬜ |
| T6 | transfer | verificado | verificado | pausado | `EnforcedPause` | ✅ `test_PauseBlocksTransfers` |
| T7 | forcedTransfer | congelado | verificado | normal | OK | ✅ `test_ForcedTransferIgnoresFreeze` |
| T8 | forcedTransfer | cualquiera | verificado | **pausado** | OK (IR-07) | ⬜ |
| T9 | forcedTransfer | cualquiera | no verificado | — | `NotVerified(to)` | ⬜ |
| T10 | mint | — | no verificado | — | `NotVerified` | ✅ `test_RevertWhen_MintToNotVerified` |
| T11 | mint por un no agente | — | — | — | AccessControl | ✅ `test_RevertWhen_NonAgentMints` |
| T12 | mint | — | verificado | **pausado** | OK (IR-08) | ⬜ |
| T13 | burn | congelado / no verificado | — | pausado | OK (IR-08) | ⬜ |
| K1 | registerIdentity | — | — | `expiresAt` = now | `InvalidExpiry` | ⬜ |
| K2 | removeIdentity | — | — | — | `isVerified` = false | ⬜ TG-03 |
| K3 | isVerified | — | — | `expiresAt` = now + 1 → warp de +1 | false (frontera `>`) | ⬜ |
| D1 | onboard | visitante nuevo | — | habilitado | KYC, 10 000 BTMF, 500 EURd, línea de 5 000 | ✅ `test_DemoOnboarding` (sin comprobar EURd) |
| D2 | onboard ×2 | — | — | — | `AlreadyOnboarded` | ✅ `test_DemoOnboarding` |
| D3 | onboard | — | — | deshabilitado | `DemoDisabled` | ⬜ |
| F1 | faucet ×2 en menos de 24 h | — | — | — | `FaucetCooldown` | ⬜ TG-11 |
