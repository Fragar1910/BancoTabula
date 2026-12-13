// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IdentityRegistry} from "../IdentityRegistry.sol";
import {MMFShareToken} from "../MMFShareToken.sol";
import {EuroStablecoinMock} from "../EuroStablecoinMock.sol";
import {CollateralLendingPool} from "../CollateralLendingPool.sol";

/**
 * @title DemoOnboarding
 * @author Capstone MERGE · Francisco Hipólito
 * @notice SOLO PARA LA DEMO EN AMOY. Simula en una transacción lo que en el piloto hace Banco Tabula
 *         fuera de cadena: KYC de la tesorería, suscripción del fondo monetario y concesión de la línea.
 * @dev Necesita AGENT_ROLE en IdentityRegistry y MMFShareToken, MINTER_ROLE en EURd y CREDIT_ROLE en el pool.
 *      Nunca desplegar en mainnet: cualquiera podría autoasignarse KYC.
 */
contract DemoOnboarding {
    // ============================================
    // CONFIGURACIÓN DE LA DEMO
    // ============================================

    uint256 public constant DEMO_SHARES = 10_000e18; // 10.000 participaciones (~10.000 € con NAV ≈ 1)
    uint256 public constant DEMO_EUR = 500e18; // euros de prueba para pagar intereses y comisiones
    uint256 public constant DEMO_CREDIT_LINE = 5_000e18; // línea del 50 % del valor, como en el Word (sec. 7)
    uint64 public constant KYC_VALIDITY = 30 days;
    uint16 public constant COUNTRY_ES = 724;
    uint8 public constant PROFESSIONAL_CLIENT = 1;

    IdentityRegistry public immutable registry;
    MMFShareToken public immutable fundToken;
    EuroStablecoinMock public immutable eur;
    CollateralLendingPool public immutable pool;
    address public immutable admin;

    bool public enabled = true;
    mapping(address => bool) public onboarded;

    event Onboarded(address indexed client, uint256 shares, uint256 creditLine);

    error DemoDisabled();
    error AlreadyOnboarded();
    error NotAdmin();
    error UnsupportedChain(uint256 chainId);

    constructor(
        IdentityRegistry registry_,
        MMFShareToken fundToken_,
        EuroStablecoinMock eur_,
        CollateralLendingPool pool_,
        address admin_
    ) {
        // REQ-DEMO-002 · ADR-008: solo testnet (Polygon Amoy 80002, Anvil 31337)
        if (block.chainid != 80002 && block.chainid != 31337) revert UnsupportedChain(block.chainid);
        registry = registry_;
        fundToken = fundToken_;
        eur = eur_;
        pool = pool_;
        admin = admin_;
    }

    /// @notice Alta exprés del visitante como "tesorería de empresa" de prueba.
    function onboard() external {
        if (!enabled) revert DemoDisabled();
        if (onboarded[msg.sender]) revert AlreadyOnboarded();
        onboarded[msg.sender] = true;

        registry.registerIdentity(
            msg.sender, COUNTRY_ES, PROFESSIONAL_CLIENT, uint64(block.timestamp) + KYC_VALIDITY
        );
        fundToken.mint(msg.sender, DEMO_SHARES);
        eur.mint(msg.sender, DEMO_EUR);
        pool.setCreditLine(msg.sender, DEMO_CREDIT_LINE);

        emit Onboarded(msg.sender, DEMO_SHARES, DEMO_CREDIT_LINE);
    }

    function setEnabled(bool enabled_) external {
        if (msg.sender != admin) revert NotAdmin();
        enabled = enabled_;
    }
}
