// Simulación en el navegador de CollateralLendingPool + NAVOracle (mismas fórmulas que el contrato).
// Permite presentar la demo sin red ni billetera; la versión on-chain usa los contratos en Amoy.
import { PILOT } from "@/config/contracts";

const BPS = 10_000;
const YEAR_S = 365 * 24 * 3600;

export type SimState = {
  now: number; // segundos (fecha simulada)
  kyc: boolean;
  walletShares: number;
  walletEur: number;
  collateral: number;
  debt: number;
  feesOwed: number;
  creditLimit: number;
  lastAccrual: number;
  nav: number;
  oracleSuspended: boolean;
  treasury: number;
  bankInterest: number;
  liquidations: number;
  log: { t: number; msg: string; kind: "ok" | "info" | "warn" | "bad" }[];
};

// Ejemplo de la presentación (anexo A1): 10 M€ en el monetario al 2,2 %, línea de 5 M€,
// necesita 5 M€ un viernes a las 19:00 y devuelve el lunes (tres días de préstamo)
export const DEMO_CLIENT = { shares: 10_000_000, creditLine: 5_000_000, eur: 100_000, firstDraw: 5_000_000 };

/** Rentabilidad del fondo monetario según la presentación: 2,2 % anual. */
export const MMF_DAILY_YIELD = 0.022 / 365;

// Viernes 11/12/2026 19:00 (hora de Madrid): fuera de horario de T2 y del reembolso del fondo
export const START = Math.floor(new Date("2026-12-11T19:00:00+01:00").getTime() / 1000);

export function initialState(): SimState {
  return {
    now: START,
    kyc: false,
    walletShares: 0,
    walletEur: 0,
    collateral: 0,
    debt: 0,
    feesOwed: 0,
    creditLimit: 0,
    lastAccrual: 0,
    nav: 1,
    oracleSuspended: false,
    treasury: 0,
    bankInterest: 0,
    liquidations: 0,
    log: [],
  };
}

export const borrowRateBps = () => PILOT.referenceRateBps + PILOT.spreadBps;
export const collateralValue = (s: SimState) => s.collateral * s.nav;
export const maxBorrow = (s: SimState) => (collateralValue(s) * PILOT.ltvBps) / BPS;
export const obligations = (s: SimState) => s.debt + s.feesOwed;
export const healthFactor = (s: SimState) =>
  obligations(s) === 0 ? Infinity : (collateralValue(s) * PILOT.liquidationThresholdBps) / BPS / obligations(s);
export const availableToBorrow = (s: SimState) =>
  Math.max(0, Math.min(maxBorrow(s) - obligations(s), s.creditLimit - s.debt));

function log(s: SimState, msg: string, kind: SimState["log"][number]["kind"] = "info"): SimState {
  return { ...s, log: [{ t: s.now, msg, kind }, ...s.log] };
}

/** _accrue del contrato: interés simple sobre la deuda y custodia sobre el valor del colateral. */
function accrue(s: SimState): SimState {
  if (!s.lastAccrual || s.now <= s.lastAccrual) return s;
  const dt = s.now - s.lastAccrual;
  const interest = (s.debt * borrowRateBps() * dt) / (BPS * YEAR_S);
  const custody = (collateralValue(s) * PILOT.custodyFeeBps * dt) / (BPS * YEAR_S);
  return {
    ...s,
    debt: s.debt + interest,
    feesOwed: s.feesOwed + custody,
    bankInterest: s.bankInterest + interest,
    lastAccrual: s.now,
  };
}

export type SimResult = { state: SimState; error?: string };

export const sim = {
  onboard(s: SimState): SimResult {
    if (s.kyc) return { state: s, error: "Ya está dado de alta" };
    const fee = (DEMO_CLIENT.creditLine * PILOT.originationFeeBps) / BPS;
    let n: SimState = {
      ...s,
      kyc: true,
      walletShares: DEMO_CLIENT.shares,
      walletEur: DEMO_CLIENT.eur,
      creditLimit: DEMO_CLIENT.creditLine,
      feesOwed: fee,
      lastAccrual: s.now,
    };
    n = log(n, "KYB aprobado: tesorería de empresa dada de alta en IdentityRegistry", "ok");
    n = log(n, `Línea de crédito de ${fmt(DEMO_CLIENT.creditLine)} concedida (apertura ${fmt(fee)})`, "info");
    return { state: n };
  },

  deposit(s: SimState, shares: number): SimResult {
    if (!s.kyc) return { state: s, error: "Primero el KYC" };
    if (shares <= 0 || shares > s.walletShares) return { state: s, error: "Participaciones insuficientes" };
    let n = accrue(s);
    n = { ...n, walletShares: n.walletShares - shares, collateral: n.collateral + shares };
    return { state: log(n, `Aportadas ${fmt(shares, "")} BTMF como colateral (siguen rindiendo)`, "ok") };
  },

  borrow(s: SimState, amount: number): SimResult {
    if (s.oracleSuspended) return { state: s, error: "Oráculo suspendido: el pool no presta hasta que el guardián revise" };
    let n = accrue(s);
    if (n.debt + amount > n.creditLimit) return { state: s, error: "Supera la línea de crédito" };
    if (n.debt + amount + n.feesOwed > maxBorrow(n)) return { state: s, error: "Supera el LTV del 80 %" };
    n = { ...n, debt: n.debt + amount, walletEur: n.walletEur + amount };
    return { state: log(n, `Préstamo de ${fmt(amount)} en EURe recibido en la billetera`, "ok") };
  },

  advance(s: SimState, seconds: number, label: string): SimResult {
    let n = { ...s, now: s.now + seconds };
    n = accrue(n);
    return { state: log(n, `${label}: intereses y custodia devengados`, "info") };
  },

  /** Pasan `days` días: el fondo sigue rindiendo (NAV sube ~2 % anual) y se devengan intereses y custodia. */
  advanceDays(s: SimState, days: number, label: string): SimResult {
    let n = accrue({ ...s, now: s.now + days * 86400 });
    const nav = n.nav * Math.pow(1 + MMF_DAILY_YIELD, days);
    n = { ...n, nav };
    return {
      state: log(n, `${label}: el fondo sigue rindiendo (NAV ${nav.toFixed(4)} €); intereses y custodia devengados`, "info"),
    };
  },

  publishNav(s: SimState, nav: number): SimResult {
    const dev = Math.abs(nav - s.nav) / s.nav;
    let n: SimState = { ...accrue(s), nav };
    if (dev * BPS > PILOT.navMaxDeviationBps) {
      n = { ...n, oracleSuspended: true };
      n = log(n, `NAV ${nav.toFixed(4)} €: salto del ${(dev * 100).toFixed(2)} % > 0,5 % → cortacircuitos, oráculo suspendido`, "warn");
    } else {
      n = log(n, `NAV publicado: ${nav.toFixed(4)} €`, "info");
    }
    return { state: n };
  },

  resumeOracle(s: SimState): SimResult {
    return { state: log({ ...s, oracleSuspended: false }, "Guardián de Banco Tabula revisa el dato y reanuda el oráculo", "info") };
  },

  liquidate(s: SimState): SimResult {
    if (s.oracleSuspended) return { state: s, error: "Oráculo suspendido" };
    let n = accrue(s);
    if (healthFactor(n) >= 1) return { state: s, error: "La posición está sana (factor de salud ≥ 1)" };
    const repay = (obligations(n) * PILOT.closeFactorBps) / BPS;
    const feePart = Math.min(repay, n.feesOwed);
    const debtPart = repay - feePart;
    const seized = Math.min((repay * (BPS + PILOT.liquidationBonusBps)) / BPS / n.nav, n.collateral);
    n = {
      ...n,
      feesOwed: n.feesOwed - feePart,
      debt: n.debt - debtPart,
      treasury: n.treasury + feePart,
      collateral: n.collateral - seized,
      liquidations: n.liquidations + 1,
    };
    return {
      state: log(n, `Banco Tabula ejecuta la prenda: paga ${fmt(repay)} y recibe ${fmt(seized, "")} BTMF (bonus 2 %)`, "bad"),
    };
  },

  repayAll(s: SimState): SimResult {
    let n = accrue(s);
    const total = obligations(n);
    if (total === 0) return { state: s, error: "No hay deuda" };
    if (n.walletEur < total) return { state: s, error: "EUR insuficientes en la billetera" };
    const interest = n.bankInterest;
    n = { ...n, walletEur: n.walletEur - total, treasury: n.treasury + n.feesOwed, debt: 0, feesOwed: 0 };
    return {
      state: log(
        n,
        `Devuelto ${fmt(total)}: intereses del préstamo ${fmt(interest)}; comisiones a tesorería y principal + interés al pool`,
        "ok"
      ),
    };
  },

  withdrawAll(s: SimState): SimResult {
    let n = accrue(s);
    if (obligations(n) > 0) return { state: s, error: "Devuelve primero la deuda" };
    if (n.collateral === 0) return { state: s, error: "No hay colateral" };
    const c = n.collateral;
    n = { ...n, collateral: 0, walletShares: n.walletShares + c };
    return { state: log(n, `Retiradas ${fmt(c, "")} BTMF: la prenda se libera al instante`, "ok") };
  },
};

function fmt(n: number, unit = "€") {
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }).format(n)}${unit ? " " + unit : ""}`;
}
