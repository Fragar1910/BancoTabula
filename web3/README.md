# web3 · contratos de la demo (Foundry)

Solidity 0.8.28 · OpenZeppelin 5.4 · forge-std 1.11 (incluidos en `lib/`, no hace falta `forge install`).

```bash
forge build
forge test -vv          # 31 tests: token, oráculo, pool (fuzz incluido) y onboarding
./deploy-amoy.sh        # comprueba saldo, despliega y verifica en Amoy, y copia ABIs + direcciones a ../web/src
```

| Contrato | Qué hace |
|---|---|
| `IdentityRegistry` | Whitelist KYC/KYB con caducidad |
| `MMFShareToken` (BTMF) | ERC-20 restringido al estilo ERC-3643 |
| `NAVOracle` | NAV diario con caducidad y cortacircuitos |
| `CollateralLendingPool` | Línea, colateral, préstamo, intereses, comisiones, liquidación |
| `EuroStablecoinMock` (EURd) | Euro de prueba con grifo |
| `demo/DemoOnboarding` | Alta exprés para visitantes (solo testnet) |

`forge test` (Foundry 1.3): 31/31 en verde.
