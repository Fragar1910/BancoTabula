# web3 · contratos de la demo (Foundry)

Solidity 0.8.28 · OpenZeppelin 5.4 · forge-std 1.11 (incluidos en `lib/`, no hace falta `forge install`).

```bash
forge build
forge test -vv          # 28 tests: token, oráculo, pool (fuzz incluido) y onboarding
forge script script/Deploy.s.sol:Deploy --rpc-url amoy --broadcast --verify
./update-abi.sh 80002   # ABIs + direcciones → ../web/src
```

| Contrato | Qué hace |
|---|---|
| `IdentityRegistry` | Whitelist KYC/KYB con caducidad |
| `MMFShareToken` (BTMF) | ERC-20 restringido al estilo ERC-3643 |
| `NAVOracle` | NAV diario con caducidad y cortacircuitos |
| `CollateralLendingPool` | Línea, colateral, préstamo, intereses, comisiones, liquidación |
| `EuroStablecoinMock` (EURd) | Euro de prueba con grifo |
| `demo/DemoOnboarding` | Alta exprés para visitantes (solo testnet) |

Los tests se han ejecutado con el runner de Solidity de Hardhat 3 (compatible con forge-std): 28/28 en verde.
Ejecuta `forge test` en tu máquina para confirmarlo con Foundry.
