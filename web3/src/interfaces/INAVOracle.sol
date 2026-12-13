// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title INAVOracle
/// @notice Oráculo del valor liquidativo (NAV) por participación del fondo monetario tokenizado.
interface INAVOracle {
    event NAVUpdated(uint256 nav, uint256 previousNav, uint64 timestamp, address indexed publisher);
    event CircuitBreakerTripped(uint256 proposedNav, uint256 previousNav, uint256 deviationBps);
    event OracleResumed(uint256 nav, address indexed guardian);

    /// @notice NAV en euros por participación, 18 decimales. Revierte si el dato está caducado o suspendido.
    function getNAV() external view returns (uint256);

    /// @notice Último NAV sin validar (para paneles). No usar para decisiones de riesgo.
    function latestNAV() external view returns (uint256 nav, uint64 updatedAt, bool suspended);
}
