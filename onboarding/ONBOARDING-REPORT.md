# SDD Onboarding Report

> Generated: 2026-12-13
> Project: Banco Tabula · Crédito 24/7 con fondo monetario tokenizado (capstone MERGE × Tritemius)
> Mode: default

## 1. Executive Summary

- **Scenario:** 5 · Brownfield with docs (confidence: **MEDIUM**, ~70 %), with strong *Tests-as-spec* (6) signals in `web3/`
- **Health Score:** **43/100 (C)**
- **Recommended approach:** Import `specs/SPEC.md` as the requirements seed, then reverse-engineer the contracts using the 28 Foundry tests as the primary source of truth. Reconcile and audit with a security focus, since this is a DeFi lending pool.
- **Estimated total effort:** L. The codebase is small (~1.4 k LOC Solidity, ~1.4 k LOC hand-written TS), so this is lower than the template's XL.
- ⚠️ **Timing:** the demo is on **15/12/2026, two days from now**, and the contracts **are not yet deployed** (`web/src/config/deployed-addresses.json` holds only zero addresses). Do SDD adoption **after** the presentation. The only pre-demo steps worth doing are `git init` and the deploy. See §6 Risk Factors.

## 2. Environment Profile

| Aspect | Finding |
|---|---|
| Root | `web_capstone_merge/`, a two-module layout without a workspace tool: `web/` + `web3/` + `specs/` |
| Languages | Solidity 0.8.28 (Foundry, EVM cancun, optimizer 200), TypeScript (strict) |
| Frameworks | Next.js 16.5 (App Router, webpack), React 19.2, Tailwind 4, wagmi 2, viem 2, RainbowKit 2 |
| Libraries | OpenZeppelin 5.4 and forge-std 1.11, vendored in `web3/lib/` |
| Dependencies (web) | 12 runtime + 6 dev (npm, `package-lock.json`) |
| Networks | Polygon Amoy (80002) and Anvil (31337) |
| Deploy | Vercel (`web/vercel.json`, Root Directory `web`), `Deploy.s.sol`, `PublishNAV.s.sol`, `update-abi.sh`, `anvil-local.sh` |
| CI/CD | **None** (no `.github/workflows`) |
| Containers | None |
| Git | **Not a git repository.** There is no history, no contributors and no age data. A root `.gitignore` exists, so a repo is planned |
| Monorepo | No (two independent packages, a single team) |

## 3. Current State Assessment

### 3.1 SDD Artifacts

| Artifact | Status |
|---|---|
| `pipeline-state.json` | ❌ Not found. Hooks have never been set up |
| `requirements/`, `spec/`, `audits/`, `test/`, `plan/`, `task/` | ❌ None |
| `AUDIT-BASELINE.md`, `SECURITY-AUDIT-BASELINE.md` | ❌ None |
| Formal IDs (REQ/UC/INV/ADR/BDD) | ❌ 0 occurrences |
| **SDD coverage** | **0 %** |

### 3.2 Existing Documentation

| File | Lines | Content | Leverage |
|---|---|---|---|
| `specs/SPEC.md` (v0.1, 05/12/2026) | 130 | Objective, business hypothesis, in/out scope table, 10 pilot parameters with code locations, parameter bounds, contract responsibilities, 7 formulas, **6 numbered invariants "covered by tests"**, 7 roles, web pages, risk→control matrix, deploy plan | **High.** It is close to an SRS. Scope maps to REQs, invariants to INV, roles to the actor model, and risks to NFR/security |
| `specs/diagramas/*.mmd` (+svg/png) | 3 diagrams | Architecture (off-chain / on-chain / web), credit sequence and liquidation branch, position state machine | **High** for architecture/plan and state-machine spec |
| `README.md` (root, `web/`, `web3/`) | ~90 | Quick start, contract table, Vercel steps | Medium |
| `web/AGENTS.md` | — | Next.js auto-generated agent rules | Low (tooling) |
| NatSpec in `Deploy.s.sol` / contracts | — | Deploy order, parameters | Medium |

There are no OpenAPI, Jira, Notion or ADR files. The documentation is fresh (5–10 Dec 2026), and its parameters **match the code**: `Deploy.s.sol` uses LTV 8000, threshold 8500, bonus 200, close factor 5000, rate 200+150, origination fee 20, custody 5, and the bounds in `_setFees` match §4.

### 3.3 Code & Test Analysis

**web3/ (Solidity)**

| Layer | Files | LOC |
|---|---|---|
| Core contracts | `CollateralLendingPool` (414), `MMFShareToken` (106), `NAVOracle` (92), `IdentityRegistry` (52), `EuroStablecoinMock` (35) | 699 |
| Demo | `demo/DemoOnboarding` (78) | 78 |
| Interfaces | `INAVOracle`, `IIdentityRegistry` | 37 |
| Scripts | `Deploy.s.sol`, `PublishNAV.s.sol` | 133 |
| Tests | `Base.t.sol` + 3 suites | 428 |

- Patterns: OpenZeppelin AccessControl (7 roles), ReentrancyGuard, Pausable, simplified ERC-3643 (whitelist/freeze/forcedTransfer), and an oracle with heartbeat and circuit breaker.
- **Tests: 28 test functions** (Pool 16 including `DemoOnboarding`, Token 8, Oracle 4), with 1 fuzz test (`testFuzz_ObligationsNeverAboveLTV`, 256 runs). The test names map almost 1:1 to the SPEC §5.2 invariants. Test-to-source ratio is ≈ 0.55.
- ⚠️ According to `web3/README.md`, the tests were run with **Hardhat 3's Solidity runner, not `forge test`**. A Foundry run has not been confirmed.

**web/ (Next.js)**

- Pages: `/`, `/demo`, `/arquitectura`. Components: `SimulatedDemo`, `OnchainDemo`, `PositionPanel`, `TxHistory`, `StressCompare`. Hook: `useTx`.
- `src/lib/simulator.ts` (202 LOC) **re-implements the contract formulas in TypeScript**. This is a deliberate duplication and a drift hotspot.
- `src/lib/contracts/*.ts` (~4.2 k LOC) contain ABIs generated by `update-abi.sh`. They are not hand-written.
- **Tests: 0.** `lint: eslint` is declared, but `eslint` is not in devDependencies and there is no eslint config. TS is `strict: true`.

**Storage:** on-chain state only. There is no DB, ORM or migrations.

## 4. Scenario Classification

**Classified as:** 5 · Brownfield with docs
**Confidence:** MEDIUM (~70 %)

### Evidence
- Working code exists in two modules (`web3/src`, `web/src`). This rules out Greenfield (1).
- A substantial non-SDD spec exists (`specs/SPEC.md` + 3 Mermaid diagrams), and no SDD artifacts or `pipeline-state.json` exist. This rules out Partial SDD (4) and SDD drift (3).
- The documentation is detailed: parameters reference code symbols (`RiskParams.ltvBps`, `NAVOracle.heartbeat`, …), so `import` will have high fidelity.
- The project is small and single-team with no workspaces, so it is not Multi-team (7). There is no git history or upstream, so it is not Fork/migration (8).

### Alternative scenarios considered
- **6 · Tests-as-spec (~60 %).** The 28 Foundry tests, including fuzz, are expressive and map to the invariants. They are not chosen as primary because the docs are good, not poor. **This is folded into the plan:** `reverse-engineer` should use a test-first strategy for `web3/`.
- **2 · Brownfield bare (<20 %).** Applies only to `web/`, which has no tests. It is handled inside the same plan.

## 5. Health Score Breakdown

| Dimension | Score | Notes |
|-----------|-------|-------|
| Requirements | 10/20 | Informal: objective, scope table and parameter table in SPEC.md. No IDs, priorities or acceptance criteria |
| Specifications | 10/20 | Partial: formulas, invariants, roles and parameter bounds. No use cases, contract interface spec, or error/event catalog |
| Tests | 8/15 | 28 contract tests with fuzz. 0 web tests. No test plan or coverage config. Foundry run unconfirmed |
| Architecture | 8/15 | 3 Mermaid diagrams and the SPEC §5–7 contract/web overview. No ADRs (e.g. simulator duplication, ERC-3643 simplification) |
| Traceability | 4/15 | SPEC → code symbols and invariants → tests are implied by name only. No IDs or links |
| Code quality | 3/10 | TS strict and OZ/ReentrancyGuard. ESLint is broken (not installed). No CI and no git |
| Pipeline state | 0/5 | No `pipeline-state.json` |
| **Total** | **43/100** | **Grade: C** |

## 6. Action Plan

**Step 0 (pre-demo, outside SDD, do now):** `git init -b main` and commit. Run `forge test -vv` with real Foundry. Deploy to Amoy, then `./update-abi.sh 80002`. Run `PublishNAV.s.sol`. SDD steps 1+ should start **after 15/12/2026**.

| Step | Skill | Purpose | Inputs | Outputs | Leverage | Effort | Health After |
|------|-------|---------|--------|---------|----------|--------|-------------|
| 1 | `/sdd:setup` | Initialize pipeline state and hooks v2 | — | `pipeline-state.json`, `.claude/settings.json` hooks | — | S | 48/100 |
| 2 | `/sdd:import specs/SPEC.md` (markdown) | Convert SPEC into SDD requirements: scope → REQ-F, parameters/bounds → REQ-NF/business rules, §5.2 → INV-001..006, roles → actors, §8 risks → security NFRs, out-of-scope → roadmap | `specs/SPEC.md`, `specs/diagramas/*.mmd` | `requirements/REQUIREMENTS.md`, partial `spec/` | SPEC already names code symbols, so fidelity is high | M | 60/100 |
| 3 | `/sdd:reverse-engineer` (test-first for `web3/`, plus `web/src/lib/simulator.ts` and `components/demo`) | Fill gaps: use cases per pool function, state machine from `estados-posicion.mmd`, error/event catalog, access-control matrix, web flows. Record findings (e.g. a broken ESLint setup, formulas duplicated in `simulator.ts`) | `web3/src`, `web3/test`, `web/src`, imported artifacts | Complete `requirements/`, `spec/`, `test/`, `plan/`, `task/` (retroactive), `findings/` | 28 test names map to use cases/INV; Mermaid diagrams map to the state machine | L | 70/100 |
| 4 | `/sdd:reconcile --dry-run` | Verify imported and reverse-engineered specs against code. Known check points: SPEC INV-6 says pause blocks "loans and withdrawals", but `depositCollateral` is also `whenNotPaused`; parity between `simulator.ts` and the contract formulas; test count "28" | `spec/`, `requirements/`, `web3/src`, `web/src` | Divergence report in `reconciliation/` | — | M | 73/100 |
| 5 | `/sdd:spec-auditor` | Audit merged specs for ambiguity: rounding, interest accrual order, bad-debt handling (`BadDebt` event), close factor at the edge, NAV decimals | `spec/` | `audits/AUDIT-BASELINE.md`, corrected `spec/` | — | M | 76/100 |
| 6 | `/sdd:security-auditor` | DeFi-specific posture: oracle manipulation/staleness, liquidation incentives, role key custody (MPC/HSM, timelock noted as future), reentrancy, `forcedTransfer` abuse, `DemoOnboarding` exposure | `spec/`, `audits/` | `audits/SECURITY-AUDIT-BASELINE.md` | SPEC §8 risk matrix | M | 79/100 |
| 7 | `/sdd:test-planner` | Formalize the test plan. Add invariant/fuzz targets (HF after liquidation, fee-before-debt repay order), simulator↔contract parity tests, and web component/e2e tests | `spec/`, `audits/`, `web3/test` | `test/` | 28 existing tests | M | 84/100 |
| 8 | `/sdd:plan-architect` | Architecture plan and ADRs for: simplified ERC-3643 vs T-REX, single-oracle NAV, bank-as-liquidator, TS simulator duplication, testnet-only onboarding | `spec/`, `audits/`, `test/`, diagrams | `plan/ARCHITECTURE.md`, ADRs | 3 Mermaid diagrams | M | 88/100 |
| 9 | `/sdd:traceability-check` (+ optional `/sdd:dashboard`) | Verify the full chain REQ → UC → INV → test → code | All artifacts | Traceability report / HTML dashboard | — | S | 90/100 |

### Risk Factors

| Risk | Impact | Mitigation |
|---|---|---|
| **Demo on 15/12/2026, contracts not deployed** (zero addresses in `deployed-addresses.json`, empty `web3/deployments/`) | High | Do step 0 first and defer SDD adoption until after the presentation. Remember the NAV heartbeat: use `NAV_HEARTBEAT` of 7 days or run `PublishNAV` the morning of the demo |
| **No git repository** | High: no rollback, and reconcile/traceability-validator rely on history and timestamps | `git init` before any SDD skill writes files |
| Tests never run with Foundry (only the Hardhat 3 runner) | Medium | Run `forge test -vv` locally and record the result as the baseline for step 3 |
| `simulator.ts` duplicates contract math | Medium: the demo can show numbers the chain would not produce | Reconcile in step 4, parity tests in step 7, and an ADR in step 8 |
| ESLint declared but not installed, no CI | Low–Medium | Add `eslint` + `eslint-config-next`, and a GitHub Actions workflow running `forge test` and `next build` |
| `.env.example` / root README contain the public Anvil key 0 | Low (a well-known dev key) | Keep it limited to local Anvil. Never reuse it on Amoy |
| Financial/regulatory domain (ECB, DORA, MiCA-adjacent) | Medium | Have `security-auditor` and `spec-auditor` treat SPEC §8 controls as explicit NFRs to verify |

## 7. Next Steps

After the demo (or right away if you prefer, once `git init` is done), start with:

```
/sdd:setup
```

Then continue with:

```
/sdd:import specs/SPEC.md
```
