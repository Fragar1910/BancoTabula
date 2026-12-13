// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {BaseTest} from "./Base.t.sol";
import {NAVOracle} from "../src/NAVOracle.sol";

contract NAVOracleTest is BaseTest {
    function test_SmallUpdateAccepted() public {
        _publishNAV(1.0004e18); // +0,04 %
        assertEq(oracle.getNAV(), 1.0004e18);
    }

    function test_CircuitBreakerOnJump() public {
        _publishNAV(0.99e18); // -1 % > 0,5 %
        (, , bool suspended) = oracle.latestNAV();
        assertTrue(suspended);
        vm.expectRevert(NAVOracle.OracleSuspended.selector);
        oracle.getNAV();
        vm.prank(bank);
        oracle.resume();
        assertEq(oracle.getNAV(), 0.99e18);
    }

    function test_RevertWhen_Stale() public {
        vm.warp(block.timestamp + 1 days + 1);
        vm.expectRevert();
        oracle.getNAV();
    }

    /// @notice REQ-ORACLE-005 · TASK-DEF-001: reanudar no revalida un NAV caducado.
    function test_ResumeDoesNotRefreshStaleNAV() public {
        _publishNAV(0.99e18); // −1 % → cortacircuitos
        vm.warp(block.timestamp + 1 days + 1); // además, caducado
        vm.prank(bank);
        oracle.resume();
        (,, bool suspended) = oracle.latestNAV();
        assertFalse(suspended);
        vm.expectRevert(); // StaleNAV: hace falta un NAV nuevo
        oracle.getNAV();
        _publishNAV(0.99e18);
        assertEq(oracle.getNAV(), 0.99e18);
    }

    function test_RevertWhen_NotPublisher() public {
        vm.prank(client);
        vm.expectRevert();
        oracle.updateNAV(1e18);
    }
}
