// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IIdentityRegistry} from "./interfaces/IIdentityRegistry.sol";
import {INAVOracle} from "./interfaces/INAVOracle.sol";

/// @title CollateralLendingPool
/// @author Capstone MERGE · Francisco Hipólito
/// @notice Pool de crédito permisionado 24/7: el cliente (tesorería de empresa) aporta participaciones
///         tokenizadas de un fondo monetario como colateral y recibe un préstamo en stablecoin euro.
///         Solo direcciones con KYC (IdentityRegistry) pueden operar. Banco Tabula aporta la liquidez,
///         concede la línea de crédito, liquida en último recurso y cobra:
///           - diferencial: tipo al cliente = coste de fondos (referenceRateBps) + margen (spreadBps)
///           - comisión de apertura sobre el aumento del límite de la línea (originationFeeBps)
///           - comisión de custodia anual sobre el valor del colateral (custodyFeeBps)
/// @dev Migración a Solidity de gridforge-lending (Anchor). Interés simple prorrateado por segundo.
///      Las comisiones se acumulan en `feesOwed` y se cobran antes que la deuda; van a `treasury`.
contract CollateralLendingPool is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ------------------------------------------------------------------ roles
    bytes32 public constant RISK_ROLE = keccak256("RISK_ROLE"); // parámetros de riesgo y tarifas
    bytes32 public constant CREDIT_ROLE = keccak256("CREDIT_ROLE"); // concede líneas de crédito
    bytes32 public constant LENDER_ROLE = keccak256("LENDER_ROLE"); // aporta / retira liquidez
    bytes32 public constant LIQUIDATOR_ROLE = keccak256("LIQUIDATOR_ROLE"); // banco como liquidador
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE"); // pausa de emergencia

    uint256 public constant BPS = 10_000;
    uint256 public constant YEAR = 365 days;
    uint256 private constant WAD = 1e18;

    // ------------------------------------------------------------- inmutables
    IERC20 public immutable collateralToken; // tMMF (participaciones del fondo)
    IERC20 public immutable loanToken; // EURe en producción, EURd en Amoy
    INAVOracle public immutable oracle;
    IIdentityRegistry public immutable identityRegistry;

    // ------------------------------------------------------------- parámetros
    struct RiskParams {
        uint16 ltvBps; // 8000 = 80 %
        uint16 liquidationThresholdBps; // 8500 = 85 %
        uint16 liquidationBonusBps; // 200 = 2 %
        uint16 closeFactorBps; // 5000 = se liquida como máximo el 50 % por llamada
    }

    struct FeeParams {
        uint16 referenceRateBps; // coste de fondos, 200 = 2,0 %
        uint16 spreadBps; // margen del banco, 150 = 1,5 % (tipo al cliente 3,5 %)
        uint16 originationFeeBps; // apertura, 20 = 0,20 % sobre el límite
        uint16 custodyFeeBps; // custodia, 5 = 0,05 % anual sobre el colateral
    }

    struct Position {
        uint256 collateral; // participaciones tMMF depositadas
        uint256 debt; // principal + intereses (EUR)
        uint256 feesOwed; // apertura + custodia pendientes (EUR)
        uint256 creditLimit; // límite concedido por el banco (EUR)
        uint64 lastAccrual;
    }

    RiskParams public risk;
    FeeParams public fees;
    address public treasury;

    mapping(address => Position) internal _positions;

    uint256 public totalCollateral;
    uint256 public totalDebt;
    uint256 public totalInterestAccrued;
    uint256 public totalOriginationFees;
    uint256 public totalCustodyFees;

    // ----------------------------------------------------------------- eventos
    event RiskParamsUpdated(RiskParams params);
    event FeeParamsUpdated(FeeParams params);
    event TreasuryUpdated(address treasury);
    event LiquiditySupplied(address indexed lender, uint256 amount);
    event LiquidityWithdrawn(address indexed lender, address indexed to, uint256 amount);
    event CreditLineSet(address indexed borrower, uint256 limit, uint256 originationFee);
    event CollateralDeposited(address indexed borrower, uint256 shares);
    event CollateralWithdrawn(address indexed borrower, uint256 shares);
    event Borrowed(address indexed borrower, uint256 amount);
    event Repaid(address indexed payer, address indexed borrower, uint256 feesPaid, uint256 debtPaid);
    event Accrued(address indexed borrower, uint256 interest, uint256 custodyFee);
    event Liquidated(
        address indexed borrower, address indexed liquidator, uint256 repaid, uint256 sharesSeized, uint256 nav
    );
    event BadDebt(address indexed borrower, uint256 remaining);

    // ----------------------------------------------------------------- errores
    error ZeroAddress();
    error ZeroAmount();
    error NotVerified(address account);
    error InvalidParams();
    error CreditLimitExceeded(uint256 requested, uint256 limit);
    error LTVExceeded(uint256 obligations, uint256 maxBorrow);
    error InsufficientLiquidity(uint256 requested, uint256 available);
    error InsufficientCollateral();
    error PositionHealthy(uint256 healthFactor);

    modifier onlyVerified() {
        if (!identityRegistry.isVerified(msg.sender)) revert NotVerified(msg.sender);
        _;
    }

    constructor(
        address admin,
        IERC20 collateralToken_,
        IERC20 loanToken_,
        INAVOracle oracle_,
        IIdentityRegistry registry_,
        address treasury_,
        RiskParams memory risk_,
        FeeParams memory fees_
    ) {
        if (
            admin == address(0) || address(collateralToken_) == address(0) || address(loanToken_) == address(0)
                || address(oracle_) == address(0) || address(registry_) == address(0) || treasury_ == address(0)
        ) revert ZeroAddress();
        collateralToken = collateralToken_;
        loanToken = loanToken_;
        oracle = oracle_;
        identityRegistry = registry_;
        treasury = treasury_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(RISK_ROLE, admin);
        _grantRole(CREDIT_ROLE, admin);
        _grantRole(LENDER_ROLE, admin);
        _grantRole(LIQUIDATOR_ROLE, admin);
        _grantRole(GUARDIAN_ROLE, admin);
        _setRisk(risk_);
        _setFees(fees_);
    }

    // =============================================================== banco

    function setRiskParams(RiskParams calldata p) external onlyRole(RISK_ROLE) {
        _setRisk(p);
    }

    function setFeeParams(FeeParams calldata p) external onlyRole(RISK_ROLE) {
        _setFees(p);
    }

    function setTreasury(address t) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (t == address(0)) revert ZeroAddress();
        treasury = t;
        emit TreasuryUpdated(t);
    }

    function supplyLiquidity(uint256 amount) external onlyRole(LENDER_ROLE) nonReentrant {
        if (amount == 0) revert ZeroAmount();
        loanToken.safeTransferFrom(msg.sender, address(this), amount);
        emit LiquiditySupplied(msg.sender, amount);
    }

    function withdrawLiquidity(uint256 amount, address to) external onlyRole(LENDER_ROLE) nonReentrant {
        uint256 available = availableLiquidity();
        if (amount > available) revert InsufficientLiquidity(amount, available);
        loanToken.safeTransfer(to, amount);
        emit LiquidityWithdrawn(msg.sender, to, amount);
    }

    /// @notice Concede o amplía la línea de crédito. La comisión de apertura se cobra sobre el aumento del límite.
    function setCreditLine(address borrower, uint256 limit) external onlyRole(CREDIT_ROLE) {
        if (!identityRegistry.isVerified(borrower)) revert NotVerified(borrower);
        _accrue(borrower);
        Position storage p = _positions[borrower];
        uint256 fee;
        if (limit > p.creditLimit) {
            fee = (limit - p.creditLimit) * fees.originationFeeBps / BPS;
            p.feesOwed += fee;
            totalOriginationFees += fee;
        }
        p.creditLimit = limit;
        if (p.lastAccrual == 0) p.lastAccrual = uint64(block.timestamp);
        emit CreditLineSet(borrower, limit, fee);
    }

    function pause() external onlyRole(GUARDIAN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(GUARDIAN_ROLE) {
        _unpause();
    }

    // ============================================================= cliente

    function depositCollateral(uint256 shares) external onlyVerified whenNotPaused nonReentrant {
        if (shares == 0) revert ZeroAmount();
        _accrue(msg.sender);
        Position storage p = _positions[msg.sender];
        p.collateral += shares;
        totalCollateral += shares;
        if (p.lastAccrual == 0) p.lastAccrual = uint64(block.timestamp);
        collateralToken.safeTransferFrom(msg.sender, address(this), shares);
        emit CollateralDeposited(msg.sender, shares);
    }

    function borrow(uint256 amount) external onlyVerified whenNotPaused nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _accrue(msg.sender);
        Position storage p = _positions[msg.sender];
        uint256 newDebt = p.debt + amount;
        if (newDebt > p.creditLimit) revert CreditLimitExceeded(newDebt, p.creditLimit);
        uint256 maxBorrow = _maxBorrow(p.collateral, oracle.getNAV());
        if (newDebt + p.feesOwed > maxBorrow) revert LTVExceeded(newDebt + p.feesOwed, maxBorrow);
        uint256 available = availableLiquidity();
        if (amount > available) revert InsufficientLiquidity(amount, available);
        p.debt = newDebt;
        totalDebt += amount;
        loanToken.safeTransfer(msg.sender, amount);
        emit Borrowed(msg.sender, amount);
    }

    /// @notice Devuelve comisiones y deuda. Se puede pagar por cuenta de otro. `type(uint256).max` = todo.
    function repay(address borrower, uint256 amount) external nonReentrant returns (uint256 paid) {
        if (amount == 0) revert ZeroAmount();
        _accrue(borrower);
        paid = _repay(msg.sender, borrower, amount);
    }

    function withdrawCollateral(uint256 shares) external onlyVerified whenNotPaused nonReentrant {
        if (shares == 0) revert ZeroAmount();
        _accrue(msg.sender);
        Position storage p = _positions[msg.sender];
        if (shares > p.collateral) revert InsufficientCollateral();
        uint256 remaining = p.collateral - shares;
        uint256 obligations = p.debt + p.feesOwed;
        if (obligations > 0) {
            uint256 maxBorrow = _maxBorrow(remaining, oracle.getNAV());
            if (obligations > maxBorrow) revert LTVExceeded(obligations, maxBorrow);
        }
        p.collateral = remaining;
        totalCollateral -= shares;
        collateralToken.safeTransfer(msg.sender, shares);
        emit CollateralWithdrawn(msg.sender, shares);
    }

    // ========================================================= liquidación

    /// @notice El banco ejecuta la prenda cuando el factor de salud baja de 1 (deuda > 85 % del colateral).
    ///         Paga hasta `closeFactorBps` de las obligaciones y recibe colateral con un bonus.
    function liquidate(address borrower, uint256 repayAmount)
        external
        onlyRole(LIQUIDATOR_ROLE)
        nonReentrant
        returns (uint256 seized)
    {
        _accrue(borrower);
        Position storage p = _positions[borrower];
        uint256 navValue = oracle.getNAV();
        uint256 hf = _healthFactor(p, navValue);
        if (hf >= WAD) revert PositionHealthy(hf);

        uint256 obligations = p.debt + p.feesOwed;
        uint256 maxRepay = obligations * risk.closeFactorBps / BPS;
        uint256 toRepay = Math.min(repayAmount, maxRepay);
        if (toRepay == 0) revert ZeroAmount();

        uint256 paid = _repay(msg.sender, borrower, toRepay);
        uint256 seizeValue = paid * (BPS + risk.liquidationBonusBps) / BPS;
        seized = Math.min(Math.mulDiv(seizeValue, WAD, navValue), p.collateral);
        p.collateral -= seized;
        totalCollateral -= seized;
        collateralToken.safeTransfer(msg.sender, seized);
        emit Liquidated(borrower, msg.sender, paid, seized, navValue);

        if (p.collateral == 0 && p.debt + p.feesOwed > 0) emit BadDebt(borrower, p.debt + p.feesOwed);
    }

    // ================================================================ vistas

    struct PositionView {
        uint256 collateral;
        uint256 collateralValue;
        uint256 debt;
        uint256 feesOwed;
        uint256 creditLimit;
        uint256 maxBorrow;
        uint256 availableToBorrow;
        uint256 healthFactor; // 1e18 = 1,0
        uint256 nav;
    }

    /// @notice Posición con intereses y custodia devengados hasta ahora (usa el último NAV publicado).
    function positionOf(address user) external view returns (PositionView memory v) {
        Position memory p = _positions[user];
        (uint256 navValue,,) = oracle.latestNAV();
        (uint256 interest, uint256 custody) = _pendingAccrual(p, navValue);
        p.debt += interest;
        p.feesOwed += custody;
        v.collateral = p.collateral;
        v.collateralValue = p.collateral * navValue / WAD;
        v.debt = p.debt;
        v.feesOwed = p.feesOwed;
        v.creditLimit = p.creditLimit;
        v.maxBorrow = _maxBorrow(p.collateral, navValue);
        uint256 obligations = p.debt + p.feesOwed;
        uint256 byLtv = v.maxBorrow > obligations ? v.maxBorrow - obligations : 0;
        uint256 byLine = p.creditLimit > p.debt ? p.creditLimit - p.debt : 0;
        v.availableToBorrow = Math.min(Math.min(byLtv, byLine), availableLiquidity());
        v.healthFactor = _healthFactor(p, navValue);
        v.nav = navValue;
    }

    function healthFactor(address user) external view returns (uint256) {
        (uint256 navValue,,) = oracle.latestNAV();
        Position memory p = _positions[user];
        (uint256 interest, uint256 custody) = _pendingAccrual(p, navValue);
        p.debt += interest;
        p.feesOwed += custody;
        return _healthFactor(p, navValue);
    }

    function borrowRateBps() public view returns (uint256) {
        return uint256(fees.referenceRateBps) + fees.spreadBps;
    }

    function availableLiquidity() public view returns (uint256) {
        return loanToken.balanceOf(address(this));
    }

    /// @notice Utilización del pool en bps (deuda / (deuda + caja)).
    function utilizationBps() external view returns (uint256) {
        uint256 cash = availableLiquidity();
        if (totalDebt + cash == 0) return 0;
        return totalDebt * BPS / (totalDebt + cash);
    }

    // ============================================================ internas

    function _accrue(address user) internal {
        Position storage p = _positions[user];
        if (p.lastAccrual == 0 || p.lastAccrual == block.timestamp) return;
        (uint256 navValue,,) = oracle.latestNAV();
        (uint256 interest, uint256 custody) = _pendingAccrual(p, navValue);
        p.lastAccrual = uint64(block.timestamp);
        if (interest == 0 && custody == 0) return;
        p.debt += interest;
        p.feesOwed += custody;
        totalDebt += interest;
        totalInterestAccrued += interest;
        totalCustodyFees += custody;
        emit Accrued(user, interest, custody);
    }

    function _pendingAccrual(Position memory p, uint256 navValue)
        internal
        view
        returns (uint256 interest, uint256 custody)
    {
        if (p.lastAccrual == 0 || block.timestamp <= p.lastAccrual) return (0, 0);
        uint256 dt = block.timestamp - p.lastAccrual;
        interest = Math.mulDiv(p.debt, borrowRateBps() * dt, BPS * YEAR);
        uint256 collateralValue = p.collateral * navValue / WAD;
        custody = Math.mulDiv(collateralValue, uint256(fees.custodyFeeBps) * dt, BPS * YEAR);
    }

    /// @dev Cobra primero comisiones (a tesorería) y después deuda (al pool).
    function _repay(address payer, address borrower, uint256 amount) internal returns (uint256 paid) {
        Position storage p = _positions[borrower];
        uint256 feePart = Math.min(amount, p.feesOwed);
        uint256 debtPart = Math.min(amount - feePart, p.debt);
        if (feePart > 0) {
            p.feesOwed -= feePart;
            loanToken.safeTransferFrom(payer, treasury, feePart);
        }
        if (debtPart > 0) {
            p.debt -= debtPart;
            totalDebt -= debtPart;
            loanToken.safeTransferFrom(payer, address(this), debtPart);
        }
        paid = feePart + debtPart;
        emit Repaid(payer, borrower, feePart, debtPart);
    }

    function _maxBorrow(uint256 shares, uint256 navValue) internal view returns (uint256) {
        return shares * navValue / WAD * risk.ltvBps / BPS;
    }

    function _healthFactor(Position memory p, uint256 navValue) internal view returns (uint256) {
        uint256 obligations = p.debt + p.feesOwed;
        if (obligations == 0) return type(uint256).max;
        uint256 adjusted = p.collateral * navValue / WAD * risk.liquidationThresholdBps / BPS;
        return Math.mulDiv(adjusted, WAD, obligations);
    }

    function _setRisk(RiskParams memory p) internal {
        if (
            p.ltvBps == 0 || p.ltvBps >= p.liquidationThresholdBps || p.liquidationThresholdBps >= BPS
                || p.liquidationBonusBps > 1_000 || p.closeFactorBps < 1_000 || p.closeFactorBps > BPS
                || uint256(p.liquidationThresholdBps) * (BPS + p.liquidationBonusBps) / BPS >= BPS
        ) revert InvalidParams();
        risk = p;
        emit RiskParamsUpdated(p);
    }

    function _setFees(FeeParams memory p) internal {
        if (p.referenceRateBps > 2_000 || p.spreadBps > 1_000 || p.originationFeeBps > 200 || p.custodyFeeBps > 100)
        {
            revert InvalidParams();
        }
        fees = p;
        emit FeeParamsUpdated(p);
    }
}
