// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {NAVOracle} from "../src/NAVOracle.sol";

/**
 * @title PublishNAV
 * @notice Publica el NAV diario (o simula un estrés para la presentación).
 *   NAV_ORACLE=0x... NEW_NAV=1000150000000000000 forge script script/PublishNAV.s.sol --rpc-url amoy --broadcast
 *   Si el salto supera el 0,5 % el oráculo queda suspendido: RESUME=true para reanudarlo en la misma ejecución.
 */
contract PublishNAV is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        NAVOracle oracle = NAVOracle(vm.envAddress("NAV_ORACLE"));
        uint256 newNav = vm.envUint("NEW_NAV");
        bool resume = vm.envOr("RESUME", false);
        vm.startBroadcast(pk);
        oracle.updateNAV(newNav);
        if (resume) oracle.resume();
        vm.stopBroadcast();
    }
}
