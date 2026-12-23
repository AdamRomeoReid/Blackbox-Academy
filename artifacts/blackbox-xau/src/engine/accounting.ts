import { MOCK_GBPUSD, OZ_PER_LOT } from "./constants";
import type { Position } from "./types";

/** USD P/L = price move x direction x lots x 100 oz. */
export function pnlUSD(pos: Position, price: number): number {
  const dir = pos.side === "BUY" ? 1 : -1;
  return (price - pos.entry) * dir * pos.lots * OZ_PER_LOT;
}

/** GBP P/L using the fixed mock FX rate. */
export function pnlGBP(pos: Position | null, price: number): number {
  if (!pos) return 0;
  return pnlUSD(pos, price) / MOCK_GBPUSD;
}

export function equityGBP(balance: number, pos: Position | null, price: number): number {
  return balance + pnlGBP(pos, price);
}

/** USD price move needed for a given GBP loss at a lot size. */
export function usdMoveForGBP(gbp: number, lots: number): number {
  return (gbp * MOCK_GBPUSD) / (lots * OZ_PER_LOT);
}

export const fmtGBP = (v: number) => `${v < 0 ? "-" : ""}£${Math.abs(v).toFixed(2)}`;
export const fmtSignedGBP = (v: number) => `${v > 0 ? "+" : v < 0 ? "-" : ""}£${Math.abs(v).toFixed(2)}`;
