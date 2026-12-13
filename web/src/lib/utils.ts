import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const eurFmt = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
const numFmt = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

/** Formatea un importe en euros (número JS). */
export const eur = (n: number) => eurFmt.format(n);
export const num = (n: number) => numFmt.format(n);
export const pct = (bps: number) => `${numFmt.format(bps / 100)} %`;

/** Convierte un bigint con 18 decimales a número (suficiente para mostrar en pantalla). */
export const fromWad = (v?: bigint) => (v === undefined ? 0 : Number(v) / 1e18);

/** Factor de salud: el contrato devuelve uint256 máximo si no hay deuda. */
export const healthLabel = (hf: number) => (!isFinite(hf) || hf > 1e6 ? "∞" : hf.toFixed(2));

export const shortAddr = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
