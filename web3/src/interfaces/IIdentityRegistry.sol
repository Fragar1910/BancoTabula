// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title IIdentityRegistry
/// @notice Registro de identidades verificadas (KYC/KYB) inspirado en el IdentityRegistry de ERC-3643.
/// @dev En ERC-3643 completo la identidad es un ONCHAINID con claims firmados por emisores de confianza.
///      Para el piloto la entidad financiera actúa como único emisor de claims (agente KYC).
interface IIdentityRegistry {
    struct Identity {
        bool verified;
        uint16 country; // ISO 3166-1 numérico (724 = España)
        uint8 investorType; // 1 = cliente profesional, 2 = contraparte elegible, 9 = infraestructura (pool, tesorería)
        uint64 expiresAt; // caducidad del KYC
    }

    event IdentityRegistered(address indexed account, uint16 country, uint8 investorType, uint64 expiresAt);
    event IdentityRemoved(address indexed account);

    function isVerified(address account) external view returns (bool);
    function identityOf(address account) external view returns (Identity memory);
}
