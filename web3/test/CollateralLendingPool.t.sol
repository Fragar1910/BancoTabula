// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {BaseTest} from "./Base.t.sol";
import {CollateralLendingPool} from "../src/CollateralLendingPool.sol";
import {DemoOnboarding} from "../src/demo/DemoOnboarding.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

contract CollateralLendingPoolTest is BaseTest {
    uint256 internal constant TEN_M = 10_000_000e18;

    // ============================================
    // ACCESO (whitelist)
    // ============================================

    function test_RevertWhen_BorrowerNotVerified() public {
        vm.prank(outsider);
        vm.expectRevert(abi.encodeWithSelector(CollateralLendingPool.NotVerified.selector, outsider));
        pool.borrow(1e18);
    }

    function test_RevertWhen_CreditLineToNotVerified() public {
        vm.prank(bank);
        vm.expectRevert(abi.encodeWithSelector(CollateralLendingPool.NotVerified.selector, outsider));
        pool.setCreditLine(outsider, 1e18);
    }

    // ============================================
    // LTV 80 % Y LÍNEA DE CRÉDITO
    // ============================================

    function test_BorrowWithinLimits() public {
        _deposit(client, TEN_M);
        uint256 before = eur.balanceOf(client);
        _borrow(client, 5_000_000e18);
        assertEq(eur.balanceOf(client) - before, 5_000_000e18);
        CollateralLendingPool.PositionView memory v = pool.positionOf(client);
        assertEq(v.debt, 5_000_000e18);
        assertEq(v.feesOwed, 10_000e18, "apertura 0,20 % sobre 5 M");
        assertEq(v.maxBorrow, 8_000_000e18, "80 % de 10 M");
    }

    function test_RevertWhen_AboveCreditLine() public {
        _deposit(client, TEN_M);
        vm.prank(client);
        vm.expectRevert(
            abi.encodeWithSelector(CollateralLendingPool.CreditLimitExceeded.selector, 5_000_001e18, 5_000_000e18)
        );
        pool.borrow(5_000_001e18);
    }

    function test_RevertWhen_AboveLTV() public {
        vm.prank(bank);
        pool.setCreditLine(client, 9_000_000e18); // fees: 0,20 % de 9 M = 18.000
        _deposit(client, TEN_M);
        vm.prank(client);
        vm.expectRevert(); // 8 M + 18.000 de comisiones > 8 M
        pool.borrow(8_000_000e18);
        _borrow(client, 8_000_000e18 - 18_000e18); // justo en el límite
    }

    function testFuzz_ObligationsNeverAboveLTV(uint256 amount) public {
        vm.prank(bank);
        pool.setCreditLine(client, 20_000_000e18);
        _deposit(client, TEN_M);
        amount = bound(amount, 1, 20_000_000e18);
        vm.prank(client);
        try pool.borrow(amount) {
            CollateralLendingPool.PositionView memory v = pool.positionOf(client);
            assertLe(v.debt + v.feesOwed, v.maxBorrow);
        } catch {}
    }

    // ============================================
    // MODELO DE INGRESOS (Word, sección 7)
    // ============================================

    /// @notice Ejemplo del Word: 10 M€ de colateral, línea 5 M€, uso medio 2 M€ durante un año.
    ///         Diferencial 1,5 % × 2 M = 30.000 €; apertura 10.000 €; custodia 5.000 € → 45.000 €.
    function test_RevenueModelExampleFromWord() public {
        _deposit(client, TEN_M);
        _borrow(client, 2_000_000e18);
        vm.warp(block.timestamp + 365 days);

        CollateralLendingPool.PositionView memory v = pool.positionOf(client);
        uint256 interest = v.debt - 2_000_000e18;
        assertEq(interest, 70_000e18, "3,5 % sobre 2 M");
        uint256 spreadIncome = interest * 150 / 350; // parte del margen sobre el coste de fondos
        assertEq(spreadIncome, 30_000e18);
        assertEq(v.feesOwed, 15_000e18, "10.000 apertura + 5.000 custodia");
        assertEq(spreadIncome + v.feesOwed, 45_000e18);

        // la tesorería cobra las comisiones al devolver
        vm.prank(client);
        pool.repay(client, type(uint256).max);
        assertEq(eur.balanceOf(treasury), 15_000e18);
        v = pool.positionOf(client);
        assertEq(v.debt + v.feesOwed, 0);
        assertEq(pool.totalDebt(), 0);
    }

    // ============================================
    // RETIRADA DE COLATERAL
    // ============================================

    function test_WithdrawKeepsLTV() public {
        _deposit(client, TEN_M);
        _borrow(client, 4_000_000e18); // obligaciones 4,01 M → colateral mínimo 5,0125 M
        vm.startPrank(client);
        vm.expectRevert();
        pool.withdrawCollateral(5_000_000e18);
        pool.withdrawCollateral(4_000_000e18);
        vm.stopPrank();
        assertEq(fund.balanceOf(address(pool)), 6_000_000e18);
    }

    function test_FullCycleRepayAndWithdraw() public {
        _deposit(client, TEN_M);
        _borrow(client, 1_000_000e18);
        vm.warp(block.timestamp + 30 days);
        _publishNAV(1.0025e18);
        vm.startPrank(client);
        pool.repay(client, type(uint256).max);
        pool.withdrawCollateral(TEN_M);
        vm.stopPrank();
        assertEq(fund.balanceOf(client), TEN_M);
    }

    // ============================================
    // LIQUIDACIÓN (umbral 85 %)
    // ============================================

    function test_LiquidationAfterNAVDrop() public {
        vm.prank(bank);
        pool.setCreditLine(client, 800_000e18); // reduce la línea; ya debe 10.000 € de apertura
        _deposit(client, 1_000_000e18);
        _borrow(client, 790_000e18); // obligaciones 800.000 = 80 % de 1 M

        // aún sano: no se puede liquidar
        vm.prank(bank);
        vm.expectRevert();
        pool.liquidate(client, type(uint256).max);

        // caída del NAV del 8 %: salta el cortacircuitos, el guardián revisa y reanuda
        vm.startPrank(bank);
        oracle.updateNAV(0.92e18);
        oracle.resume();
        assertLt(pool.healthFactor(client), 1e18);

        eur.mint(bank, 1_000_000e18); // caja del banco para ejecutar la prenda
        eur.approve(address(pool), type(uint256).max);
        uint256 seized = pool.liquidate(client, type(uint256).max);
        vm.stopPrank();

        assertGt(seized, 0);
        assertEq(fund.balanceOf(bank), seized);
        CollateralLendingPool.PositionView memory v = pool.positionOf(client);
        assertEq(v.collateral, 1_000_000e18 - seized);
        assertEq(v.debt + v.feesOwed, 400_000e18, "close factor 50 %");
        assertGe(pool.healthFactor(client), 1e18, "la posicion vuelve a estar sana");
    }

    function test_RevertWhen_LiquidatorWithoutRole() public {
        vm.prank(client);
        vm.expectRevert();
        pool.liquidate(client, 1);
    }

    // ============================================
    // CONTROLES DE EMERGENCIA
    // ============================================

    function test_PauseBlocksBorrowButAllowsRepay() public {
        _deposit(client, TEN_M);
        _borrow(client, 1_000e18);
        vm.prank(bank);
        pool.pause();
        vm.prank(client);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        pool.borrow(1e18);
        vm.prank(client);
        pool.repay(client, type(uint256).max);
    }

    function test_RevertWhen_OracleStale() public {
        _deposit(client, TEN_M);
        vm.warp(block.timestamp + 2 days);
        vm.prank(client);
        vm.expectRevert();
        pool.borrow(1e18);
    }

    function test_RevertWhen_InvalidRiskParams() public {
        vm.prank(bank);
        vm.expectRevert(CollateralLendingPool.InvalidParams.selector);
        pool.setRiskParams(
            CollateralLendingPool.RiskParams({
                ltvBps: 8_600, liquidationThresholdBps: 8_500, liquidationBonusBps: 200, closeFactorBps: 5_000
            })
        );
    }

    function test_LenderWithdrawsOnlyIdleCash() public {
        _deposit(client, TEN_M);
        _borrow(client, 4_990_000e18); // caja restante: 20 M - 4,99 M = 15,01 M
        vm.startPrank(bank);
        vm.expectRevert();
        pool.withdrawLiquidity(16_000_000e18, bank);
        pool.withdrawLiquidity(15_000_000e18, bank);
        vm.stopPrank();
        assertEq(pool.availableLiquidity(), 10_000e18);
    }

    // ============================================
    // DEMO
    // ============================================

    function test_DemoOnboarding() public {
        address visitor = makeAddr("visitante");
        vm.prank(visitor);
        onboarding.onboard();
        assertTrue(registry.isVerified(visitor));
        assertEq(fund.balanceOf(visitor), 10_000e18);
        CollateralLendingPool.PositionView memory v = pool.positionOf(visitor);
        assertEq(v.creditLimit, 5_000e18);

        vm.prank(visitor);
        vm.expectRevert();
        onboarding.onboard();
    }

    /// @notice REQ-DEMO-002 · TASK-DEF-004: DemoOnboarding nunca se despliega fuera de testnet.
    function test_RevertWhen_DemoOnboardingOnMainnet() public {
        vm.chainId(137); // Polygon PoS mainnet
        vm.expectRevert(abi.encodeWithSelector(DemoOnboarding.UnsupportedChain.selector, 137));
        new DemoOnboarding(registry, fund, eur, pool, bank);
    }

    function test_DemoOnboardingDeploysOnAmoy() public {
        vm.chainId(80002); // Polygon Amoy
        DemoOnboarding d = new DemoOnboarding(registry, fund, eur, pool, bank);
        assertTrue(d.enabled());
    }
}
