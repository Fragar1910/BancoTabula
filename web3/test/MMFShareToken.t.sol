// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {BaseTest} from "./Base.t.sol";
import {MMFShareToken} from "../src/MMFShareToken.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

contract MMFShareTokenTest is BaseTest {
    function test_TransferBetweenVerified() public {
        vm.prank(client);
        fund.transfer(bank, 1e18);
        assertEq(fund.balanceOf(bank), 1e18);
    }

    function test_RevertWhen_ReceiverNotVerified() public {
        vm.prank(client);
        vm.expectRevert(abi.encodeWithSelector(MMFShareToken.NotVerified.selector, outsider));
        fund.transfer(outsider, 1e18);
    }

    function test_RevertWhen_MintToNotVerified() public {
        vm.prank(bank);
        vm.expectRevert(abi.encodeWithSelector(MMFShareToken.NotVerified.selector, outsider));
        fund.mint(outsider, 1e18);
    }

    function test_RevertWhen_KYCExpired() public {
        vm.warp(block.timestamp + ONE_YEAR_KYC + 1);
        vm.prank(client);
        vm.expectRevert(abi.encodeWithSelector(MMFShareToken.NotVerified.selector, bank));
        fund.transfer(bank, 1e18);
    }

    function test_FreezeBlocksTransfers() public {
        vm.prank(bank);
        fund.setAddressFrozen(client, true);
        vm.prank(client);
        vm.expectRevert(abi.encodeWithSelector(MMFShareToken.AccountFrozen.selector, client));
        fund.transfer(bank, 1e18);
        assertFalse(fund.canTransfer(client, bank, 1e18));
    }

    function test_ForcedTransferIgnoresFreeze() public {
        vm.startPrank(bank);
        fund.setAddressFrozen(client, true);
        fund.forcedTransfer(client, bank, 5e18);
        vm.stopPrank();
        assertEq(fund.balanceOf(bank), 5e18);
    }

    function test_PauseBlocksTransfers() public {
        vm.prank(bank);
        fund.pause();
        vm.prank(client);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        fund.transfer(bank, 1e18);
    }

    function test_RevertWhen_NonAgentMints() public {
        vm.prank(client);
        vm.expectRevert();
        fund.mint(client, 1e18);
    }
}
