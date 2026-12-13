// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {INAVOracle} from "./interfaces/INAVOracle.sol";

/// @title NAVOracle
/// @author Capstone MERGE · Francisco Hipólito
/// @notice NAV por participación publicado por un publicador autorizado (gestora o administrador del fondo)
///         con cortacircuitos: el dato deja de ser válido si tiene más de `heartbeat` segundos o si un
///         cambio supera `maxDeviationBps`. En ese caso el oráculo queda suspendido hasta que un guardián
///         lo revise y lo reanude.
/// @dev En producción: varias fuentes (gestora + administrador + Chainlink NAVLink/SmartData) y mediana.
contract NAVOracle is AccessControl, INAVOracle {
    bytes32 public constant PUBLISHER_ROLE = keccak256("PUBLISHER_ROLE");
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");

    uint256 public constant BPS = 10_000;

    uint256 public nav; // EUR por participación, 18 decimales
    uint64 public updatedAt;
    bool public suspended;

    uint64 public heartbeat; // p. ej. 24 h
    uint16 public maxDeviationBps; // p. ej. 50 = 0,5 %

    error ZeroNAV();
    error StaleNAV(uint64 updatedAt, uint64 heartbeat);
    error OracleSuspended();
    error InvalidConfig();

    event ConfigUpdated(uint64 heartbeat, uint16 maxDeviationBps);

    constructor(address admin, uint256 initialNav, uint64 heartbeat_, uint16 maxDeviationBps_) {
        if (initialNav == 0) revert ZeroNAV();
        if (heartbeat_ == 0 || maxDeviationBps_ == 0 || maxDeviationBps_ > BPS) revert InvalidConfig();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PUBLISHER_ROLE, admin);
        _grantRole(GUARDIAN_ROLE, admin);
        heartbeat = heartbeat_;
        maxDeviationBps = maxDeviationBps_;
        nav = initialNav;
        updatedAt = uint64(block.timestamp);
        emit NAVUpdated(initialNav, 0, updatedAt, admin);
    }

    /// @notice Publica un nuevo NAV. Si salta más de `maxDeviationBps`, se guarda pero el oráculo se suspende.
    function updateNAV(uint256 newNav) external onlyRole(PUBLISHER_ROLE) {
        if (newNav == 0) revert ZeroNAV();
        uint256 prev = nav;
        uint256 diff = newNav > prev ? newNav - prev : prev - newNav;
        uint256 deviationBps = diff * BPS / prev;
        nav = newNav;
        updatedAt = uint64(block.timestamp);
        emit NAVUpdated(newNav, prev, updatedAt, msg.sender);
        if (deviationBps > maxDeviationBps) {
            suspended = true;
            emit CircuitBreakerTripped(newNav, prev, deviationBps);
        }
    }

    /// @notice El guardián revisa el salto (p. ej. evento de crédito real en la cartera) y reanuda.
    /// @dev No toca `updatedAt`: un NAV caducado sigue caducado hasta un nuevo `updateNAV` (REQ-ORACLE-005).
    function resume() external onlyRole(GUARDIAN_ROLE) {
        suspended = false;
        emit OracleResumed(nav, msg.sender);
    }

    /// @notice Pausa de emergencia manual.
    function suspend() external onlyRole(GUARDIAN_ROLE) {
        suspended = true;
    }

    function setConfig(uint64 heartbeat_, uint16 maxDeviationBps_) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (heartbeat_ == 0 || maxDeviationBps_ == 0 || maxDeviationBps_ > BPS) revert InvalidConfig();
        heartbeat = heartbeat_;
        maxDeviationBps = maxDeviationBps_;
        emit ConfigUpdated(heartbeat_, maxDeviationBps_);
    }

    /// @inheritdoc INAVOracle
    function getNAV() external view returns (uint256) {
        if (suspended) revert OracleSuspended();
        if (block.timestamp > uint256(updatedAt) + heartbeat) revert StaleNAV(updatedAt, heartbeat);
        return nav;
    }

    /// @inheritdoc INAVOracle
    function latestNAV() external view returns (uint256, uint64, bool) {
        return (nav, updatedAt, suspended);
    }
}
