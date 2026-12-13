// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";

import {IdentityRegistry} from "../src/IdentityRegistry.sol";
import {MMFShareToken} from "../src/MMFShareToken.sol";
import {EuroStablecoinMock} from "../src/EuroStablecoinMock.sol";
import {NAVOracle} from "../src/NAVOracle.sol";
import {CollateralLendingPool} from "../src/CollateralLendingPool.sol";
import {DemoOnboarding} from "../src/demo/DemoOnboarding.sol";

/**
 * @title Deploy
 * @notice Despliega la demo de Banco Tabula (colateral monetario tokenizado → crédito 24/7 en EUR).
 *
 * ORDEN:
 * 1. IdentityRegistry (whitelist KYC)
 * 2. MMFShareToken "Banco Tabula Monetario FI (tokenizado)" (BTMF)
 * 3. EuroStablecoinMock (EURd, sustituto de EURe en testnet)
 * 4. NAVOracle (NAV 1,00 €, heartbeat y cortacircuitos 0,5 %)
 * 5. CollateralLendingPool (LTV 80 %, umbral 85 %, 2,0 % + 1,5 %, apertura 0,20 %, custodia 0,05 %)
 * 6. DemoOnboarding (alta exprés de visitantes; solo testnet)
 *
 * USO:
 *   Local (Anvil):
 *     forge script script/Deploy.s.sol:Deploy --rpc-url http://127.0.0.1:8545 --broadcast
 *   Polygon Amoy (chainId 80002):
 *     forge script script/Deploy.s.sol:Deploy --rpc-url amoy --broadcast --verify
 *
 * VARIABLES (.env): PRIVATE_KEY, AMOY_RPC_URL, POLYGONSCAN_API_KEY,
 *   NAV_HEARTBEAT (s, por defecto 7 días en testnet para que la demo no caduque; 24 h en el piloto)
 */
contract Deploy is Script {
    // ============================================
    // PARÁMETROS DEL PILOTO (Word de estrategia, sección 7)
    // ============================================
    uint256 internal constant INITIAL_NAV = 1e18;
    uint16 internal constant MAX_NAV_DEVIATION_BPS = 50; // 0,5 %
    uint256 internal constant POOL_LIQUIDITY = 10_000_000e18; // 10 M EURd de liquidez de Banco Tabula
    uint16 internal constant COUNTRY_ES = 724;
    uint8 internal constant INFRA = 9;

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address admin = vm.addr(pk);
        address treasury = vm.envOr("TREASURY", admin);
        uint64 heartbeat = uint64(vm.envOr("NAV_HEARTBEAT", uint256(7 days)));

        vm.startBroadcast(pk);

        IdentityRegistry registry = new IdentityRegistry(admin);
        MMFShareToken fund = new MMFShareToken("Banco Tabula Monetario FI (tokenizado)", "BTMF", admin, registry);
        EuroStablecoinMock eur = new EuroStablecoinMock(admin);
        NAVOracle oracle = new NAVOracle(admin, INITIAL_NAV, heartbeat, MAX_NAV_DEVIATION_BPS);
        CollateralLendingPool pool = new CollateralLendingPool(
            admin,
            fund,
            eur,
            oracle,
            registry,
            treasury,
            CollateralLendingPool.RiskParams({
                ltvBps: 8_000, liquidationThresholdBps: 8_500, liquidationBonusBps: 200, closeFactorBps: 5_000
            }),
            CollateralLendingPool.FeeParams({
                referenceRateBps: 200, spreadBps: 150, originationFeeBps: 20, custodyFeeBps: 5
            })
        );
        DemoOnboarding onboarding = new DemoOnboarding(registry, fund, eur, pool, admin);

        // Identidades de infraestructura: el pool custodia BTMF y el banco liquida
        uint64 exp = uint64(block.timestamp + 365 days);
        registry.registerIdentity(address(pool), COUNTRY_ES, INFRA, exp);
        registry.registerIdentity(admin, COUNTRY_ES, INFRA, exp);
        if (treasury != admin) registry.registerIdentity(treasury, COUNTRY_ES, INFRA, exp);

        // Permisos del onboarding de la demo
        registry.grantRole(registry.AGENT_ROLE(), address(onboarding));
        fund.grantRole(fund.AGENT_ROLE(), address(onboarding));
        eur.grantRole(eur.MINTER_ROLE(), address(onboarding));
        pool.grantRole(pool.CREDIT_ROLE(), address(onboarding));

        // Liquidez inicial del banco
        eur.mint(admin, POOL_LIQUIDITY);
        eur.approve(address(pool), POOL_LIQUIDITY);
        pool.supplyLiquidity(POOL_LIQUIDITY);

        vm.stopBroadcast();

        console2.log("IdentityRegistry     ", address(registry));
        console2.log("MMFShareToken (BTMF) ", address(fund));
        console2.log("EuroStablecoinMock   ", address(eur));
        console2.log("NAVOracle            ", address(oracle));
        console2.log("CollateralLendingPool", address(pool));
        console2.log("DemoOnboarding       ", address(onboarding));

        string memory k = "deploy";
        vm.serializeUint(k, "chainId", block.chainid);
        vm.serializeAddress(k, "identityRegistry", address(registry));
        vm.serializeAddress(k, "fundToken", address(fund));
        vm.serializeAddress(k, "eurToken", address(eur));
        vm.serializeAddress(k, "navOracle", address(oracle));
        vm.serializeAddress(k, "lendingPool", address(pool));
        string memory json = vm.serializeAddress(k, "demoOnboarding", address(onboarding));
        vm.writeJson(json, string.concat("./deployments/", vm.toString(block.chainid), ".json"));
    }
}
