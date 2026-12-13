// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {IdentityRegistry} from "../src/IdentityRegistry.sol";
import {MMFShareToken} from "../src/MMFShareToken.sol";
import {EuroStablecoinMock} from "../src/EuroStablecoinMock.sol";
import {NAVOracle} from "../src/NAVOracle.sol";
import {CollateralLendingPool} from "../src/CollateralLendingPool.sol";
import {DemoOnboarding} from "../src/demo/DemoOnboarding.sol";

/**
 * @title BaseTest
 * @notice Despliegue común: Banco Tabula (admin), su tesorería, una empresa cliente y un tercero sin KYC.
 */
abstract contract BaseTest is Test {
    // ============================================
    // ACTORES
    // ============================================
    address internal bank = makeAddr("bancoTabula");
    address internal treasury = makeAddr("tesoreriaBanco");
    address internal client = makeAddr("tesoreriaEmpresa");
    address internal outsider = makeAddr("sinKYC");

    IdentityRegistry internal registry;
    MMFShareToken internal fund;
    EuroStablecoinMock internal eur;
    NAVOracle internal oracle;
    CollateralLendingPool internal pool;
    DemoOnboarding internal onboarding;

    uint256 internal constant NAV0 = 1e18; // 1,00 € por participación
    uint256 internal constant LIQUIDITY = 20_000_000e18;
    uint64 internal constant ONE_YEAR_KYC = 365 days;

    function setUp() public virtual {
        vm.warp(1_765_000_000);
        vm.startPrank(bank);
        registry = new IdentityRegistry(bank);
        fund = new MMFShareToken("Banco Tabula Monetario FI (tokenizado)", "BTMF", bank, registry);
        eur = new EuroStablecoinMock(bank);
        oracle = new NAVOracle(bank, NAV0, 1 days, 50);
        pool = new CollateralLendingPool(
            bank,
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
        onboarding = new DemoOnboarding(registry, fund, eur, pool, bank);

        uint64 exp = uint64(block.timestamp) + ONE_YEAR_KYC;
        registry.registerIdentity(address(pool), 724, 9, exp);
        registry.registerIdentity(bank, 724, 9, exp);
        registry.registerIdentity(client, 724, 1, exp);

        registry.grantRole(registry.AGENT_ROLE(), address(onboarding));
        fund.grantRole(fund.AGENT_ROLE(), address(onboarding));
        eur.grantRole(eur.MINTER_ROLE(), address(onboarding));
        pool.grantRole(pool.CREDIT_ROLE(), address(onboarding));

        eur.mint(bank, LIQUIDITY);
        eur.approve(address(pool), LIQUIDITY);
        pool.supplyLiquidity(LIQUIDITY);

        fund.mint(client, 10_000_000e18); // 10 M participaciones ≈ 10 M€ (ejemplo del Word)
        eur.mint(client, 1_000_000e18);
        pool.setCreditLine(client, 5_000_000e18);
        vm.stopPrank();

        vm.startPrank(client);
        fund.approve(address(pool), type(uint256).max);
        eur.approve(address(pool), type(uint256).max);
        vm.stopPrank();
    }

    function _deposit(address who, uint256 shares) internal {
        vm.prank(who);
        pool.depositCollateral(shares);
    }

    function _borrow(address who, uint256 amount) internal {
        vm.prank(who);
        pool.borrow(amount);
    }

    /// @dev Mantiene el NAV fresco tras un vm.warp largo.
    function _publishNAV(uint256 nav) internal {
        vm.prank(bank);
        oracle.updateNAV(nav);
    }
}
