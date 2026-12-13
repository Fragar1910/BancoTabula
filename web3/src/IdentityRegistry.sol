// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IIdentityRegistry} from "./interfaces/IIdentityRegistry.sol";

/// @title IdentityRegistry
/// @author Capstone MERGE · Francisco Hipólito
/// @notice Whitelist KYC/KYB controlada por Banco Tabula. La consultan el token del fondo y el pool de préstamos.
contract IdentityRegistry is AccessControl, IIdentityRegistry {
    /// @notice Agente KYC (onboarding del banco). Equivale al "agent" de ERC-3643.
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");

    mapping(address => Identity) private _identities;

    error ZeroAddress();
    error InvalidExpiry();

    constructor(address admin) {
        if (admin == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(AGENT_ROLE, admin);
    }

    /// @notice Da de alta o actualiza una identidad verificada.
    function registerIdentity(address account, uint16 country, uint8 investorType, uint64 expiresAt)
        external
        onlyRole(AGENT_ROLE)
    {
        if (account == address(0)) revert ZeroAddress();
        if (expiresAt <= block.timestamp) revert InvalidExpiry();
        _identities[account] = Identity({verified: true, country: country, investorType: investorType, expiresAt: expiresAt});
        emit IdentityRegistered(account, country, investorType, expiresAt);
    }

    /// @notice Baja de una identidad (fin de relación, sanciones, KYT negativo...).
    function removeIdentity(address account) external onlyRole(AGENT_ROLE) {
        delete _identities[account];
        emit IdentityRemoved(account);
    }

    /// @inheritdoc IIdentityRegistry
    function isVerified(address account) public view returns (bool) {
        Identity storage id = _identities[account];
        return id.verified && id.expiresAt > block.timestamp;
    }

    /// @inheritdoc IIdentityRegistry
    function identityOf(address account) external view returns (Identity memory) {
        return _identities[account];
    }
}
