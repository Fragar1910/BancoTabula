# Banco Tabula · 24/7 credit backed by a tokenized money market fund

**English** · [Español](README.es.md)

> 🏆 **Best Project Award**, Capstone *"DeFi and institutional on-chain infrastructure"* (MERGE Institute × Tritemius, December 2026).
> Banco Tabula is a fictitious bank used to present a real-world case brief.

**Live demo:** [banco-tabula.vercel.app](https://banco-tabula.vercel.app/) · **Network:** Polygon Amoy testnet (chainId 80002) · **Stack:** Solidity 0.8.28, Foundry, OpenZeppelin 5, Next.js 16, wagmi, viem, RainbowKit

---

## The problem and the proposal

A corporate treasury keeps millions parked in a euro money market fund. When it needs cash on a Friday at 7 pm, it has to redeem the fund and wait for the next business day.

Banco Tabula lets the treasury **pledge tokenized fund shares as collateral and borrow a euro stablecoin in minutes, at any hour, without selling the fund**. The fund keeps earning while it secures the loan, and the bank earns spread, origination and custody fees on a permissioned pool it fully controls (KYC, credit and custody) on a public network.

The use case was chosen with a scoring matrix (4.1 / 5, the only option the bank can launch alone, without a consortium) and comes with a business model, a risk analysis (MiCA, DORA, oracle and liquidity risk) and a 12-month roadmap aligned with the ECB's 2027 plans for DLT collateral.

## Architecture

![Architecture](specs/diagramas/arquitectura.png)

| Layer | Components |
|---|---|
| Off-chain trust layer (bank) | KYC/KYB onboarding, KYT and sanctions screening, credit and risk desk, MPC/HSM custody of role keys |
| On-chain (Polygon PoS) | Identity registry, restricted fund token, NAV oracle, lending pool, EUR stablecoin |
| Web (Vercel) | Landing, guided demo (browser simulation + on-chain mode), architecture page |

More diagrams: [credit flow](specs/diagramas/flujo-credito.png) · [position lifecycle](specs/diagramas/estados-posicion.png) · full specification in [`specs/SPEC.md`](specs/SPEC.md) (Spanish).

## Smart contracts (`web3/`)

| Contract | What it does |
|---|---|
| `IdentityRegistry` | KYC/KYB whitelist with country, investor type and expiry |
| `MMFShareToken` (BTMF) | ERC-20 restricted to verified holders, ERC-3643 style: `freeze`, `forcedTransfer`, `pause`, agent `mint`/`burn`, `canTransfer` |
| `NAVOracle` | 18-decimal NAV with staleness heartbeat and a 0.5 % circuit breaker; guardian `resume()` |
| `CollateralLendingPool` | Credit lines, collateral, borrowing, per-second interest, fees, health factor and partial liquidation |
| `EuroStablecoinMock` (EURd) | Test euro stablecoin with a daily faucet (stands in for Monerium EURe) |
| `demo/DemoOnboarding` | One-click onboarding for demo visitors (reverts on mainnet) |

**Risk parameters:** LTV 80 %, liquidation threshold 85 %, liquidation bonus 2 %, close factor 50 %, rate 2.0 % cost of funds + 1.5 % spread, origination 0.20 %, custody 0.05 %.
**Security:** OpenZeppelin AccessControl with seven segregated roles, ReentrancyGuard, Pausable, bounded parameter setters, and invariants covered by unit and fuzz tests (e.g. no borrow can leave a position above 80 % LTV; nothing can be borrowed against a stale or suspended NAV).

### Deployed on Polygon Amoy (verified)

| Contract | Address |
|---|---|
| IdentityRegistry | _ADDR_identityRegistry_ |
| MMFShareToken (BTMF) | _ADDR_fundToken_ |
| EuroStablecoinMock (EURd) | _ADDR_eurToken_ |
| NAVOracle | _ADDR_navOracle_ |
| CollateralLendingPool | _ADDR_lendingPool_ |
| DemoOnboarding | _ADDR_demoOnboarding_ |

## Run it

```bash
# Contracts: build and test (31 tests, fuzz included)
cd web3
forge build
forge test -vv

# Local chain + frontend
./anvil-local.sh            # terminal 1: starts Anvil, deploys, points the web at chain 31337
cd ../web && npm install && npm run dev   # terminal 2: http://localhost:3000
```

Deploy to Amoy: `cp web3/.env.example web3/.env`, fill in a **testnet-only** key and an Etherscan API key, then `./web3/deploy-amoy.sh` (checks balance, deploys, verifies and updates `web/src/config/deployed-addresses.json`).

## Repository map

| Folder | Content |
|---|---|
| `web3/` | Foundry project: contracts, tests, deploy scripts |
| `web/` | Next.js frontend (deployed on Vercel, root directory `web`) |
| `specs/` | Specification and diagrams (Mermaid, SVG, PNG) |
| `requirements/`, `spec/`, `plan/`, `task/`, `test/` | Spec-driven development artifacts with requirement → test traceability |

## Scope and limitations

This is a testnet demo, not production code. It has not been audited. The production design replaces EURd with Monerium EURe, BTMF with a real tokenized fund, the simplified whitelist with full ERC-3643 (ONCHAINID, ModularCompliance), and adds multi-source NAV, a timelock on parameter changes and external audits.

## Author

Francisco Hipólito García Martínez · [GitHub](https://github.com/Fragar1910)
Team capstone project; this repository contains my tokenization strategy, specification and on-chain demo.

License: MIT
