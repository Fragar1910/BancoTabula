// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IIdentityRegistry} from "./interfaces/IIdentityRegistry.sol";

/// @title MMFShareToken (tMMF)
/// @author Capstone MERGE · Francisco Hipólito
/// @notice Participaciones tokenizadas del fondo monetario en euros de la gestora de Banco Tabula. ERC-20 con restricciones
///         siguiendo el modelo de ERC-3643 (T-REX): solo direcciones verificadas pueden recibir o
///         enviar, el agente puede congelar, forzar transferencias (recuperación / orden judicial),
///         emitir, amortizar y pausar.
/// @dev Simplificación respecto a ERC-3643 completo: sin ONCHAINID ni ModularCompliance; el cumplimiento
///      se delega en IdentityRegistry. La interfaz de agente (freeze, forcedTransfer, mint, burn, pause)
///      mantiene los mismos nombres para facilitar la migración a T-REX.
contract MMFShareToken is ERC20, AccessControl, Pausable {
    /// @notice Agente de transferencias / gestora del fondo.
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");

    IIdentityRegistry public identityRegistry;
    mapping(address => bool) public isFrozen;

    event IdentityRegistryUpdated(address indexed registry);
    event AddressFrozen(address indexed account, bool frozen, address indexed agent);
    event ForcedTransfer(address indexed from, address indexed to, uint256 amount, address indexed agent);

    error ZeroAddress();
    error NotVerified(address account);
    error AccountFrozen(address account);

    constructor(string memory name_, string memory symbol_, address admin, IIdentityRegistry registry)
        ERC20(name_, symbol_)
    {
        if (admin == address(0) || address(registry) == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(AGENT_ROLE, admin);
        identityRegistry = registry;
        emit IdentityRegistryUpdated(address(registry));
    }

    // ----------------------------------------------------------------- agente

    function setIdentityRegistry(IIdentityRegistry registry) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (address(registry) == address(0)) revert ZeroAddress();
        identityRegistry = registry;
        emit IdentityRegistryUpdated(address(registry));
    }

    /// @notice Emisión de participaciones tras una suscripción en el fondo.
    function mint(address to, uint256 amount) external onlyRole(AGENT_ROLE) {
        _mint(to, amount);
    }

    /// @notice Amortización tras un reembolso en el fondo.
    function burn(address from, uint256 amount) external onlyRole(AGENT_ROLE) {
        _burn(from, amount);
    }

    function setAddressFrozen(address account, bool frozen) external onlyRole(AGENT_ROLE) {
        isFrozen[account] = frozen;
        emit AddressFrozen(account, frozen, msg.sender);
    }

    /// @notice Transferencia forzada por el agente (pérdida de claves, orden judicial, ejecución de prenda).
    /// @dev Ignora la congelación del origen, pero el destino debe estar verificado.
    function forcedTransfer(address from, address to, uint256 amount) external onlyRole(AGENT_ROLE) {
        if (!identityRegistry.isVerified(to)) revert NotVerified(to);
        _forced = true;
        _transfer(from, to, amount);
        _forced = false;
        emit ForcedTransfer(from, to, amount, msg.sender);
    }

    function pause() external onlyRole(AGENT_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(AGENT_ROLE) {
        _unpause();
    }

    // ------------------------------------------------------------- compliance

    /// @notice Comprobación previa (equivalente a canTransfer de ERC-3643) para la UI.
    function canTransfer(address from, address to, uint256 amount) external view returns (bool) {
        if (paused() || isFrozen[from] || isFrozen[to]) return false;
        if (!identityRegistry.isVerified(from) || !identityRegistry.isVerified(to)) return false;
        return balanceOf(from) >= amount;
    }

    bool private _forced;

    function _update(address from, address to, uint256 value) internal override {
        if (to != address(0) && !identityRegistry.isVerified(to)) revert NotVerified(to);
        bool isTransfer = from != address(0) && to != address(0);
        if (isTransfer && !_forced) {
            _requireNotPaused();
            if (isFrozen[from]) revert AccountFrozen(from);
            if (isFrozen[to]) revert AccountFrozen(to);
            if (!identityRegistry.isVerified(from)) revert NotVerified(from);
        }
        super._update(from, to, value);
    }
}
