import type { Config, Indicators, Side } from "./types";

export function sma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  let sum = 0;
  for (let i = values.length - period; i < values.length; i++) sum += values[i];
  return sum / period;
}

export function computeIndicators(ticks: number[], cfg: Config): Indicators {
  const fast = sma(ticks, cfg.fastPeriod);
  const slow = sma(ticks, cfg.slowPeriod);
  const back = ticks.length > cfg.momentumLookback ? ticks[ticks.length - 1 - cfg.momentumLookback] : null;
  const momentum = back === null ? null : ticks[ticks.length - 1] - back;
  return { fast, slow, momentum };
}

export interface Signal {
  side: Side;
  rule: "MA CROSSOVER" | "MOMENTUM";
  reason: string;
}

export interface SignalResult {
  signal: Signal | null;
  diff: number | null;
  momentumHot: boolean;
}

/**
 * Deterministic rules. A signal fires only on an edge (a fresh cross, or
 * momentum newly crossing its threshold), never on every tick.
 */
export function evaluateSignal(
  ind: Indicators,
  prevDiff: number | null,
  prevMomentumHot: boolean,
  cfg: Config,
): SignalResult {
  const diff = ind.fast !== null && ind.slow !== null ? ind.fast - ind.slow : null;
  const momentumHot = ind.momentum !== null && Math.abs(ind.momentum) >= cfg.momentumThresholdUSD;
  let signal: Signal | null = null;

  if (cfg.maEnabled && diff !== null && prevDiff !== null && ind.fast !== null && ind.slow !== null) {
    if (prevDiff <= 0 && diff > 0) {
      signal = {
        side: "BUY",
        rule: "MA CROSSOVER",
        reason: `SMA${cfg.fastPeriod} ${ind.fast.toFixed(2)} crossed above SMA${cfg.slowPeriod} ${ind.slow.toFixed(2)}`,
      };
    } else if (prevDiff >= 0 && diff < 0) {
      signal = {
        side: "SELL",
        rule: "MA CROSSOVER",
        reason: `SMA${cfg.fastPeriod} ${ind.fast.toFixed(2)} crossed below SMA${cfg.slowPeriod} ${ind.slow.toFixed(2)}`,
      };
    }
  }

  if (!signal && cfg.momentumEnabled && momentumHot && !prevMomentumHot && ind.momentum !== null) {
    const side: Side = ind.momentum > 0 ? "BUY" : "SELL";
    signal = {
      side,
      rule: "MOMENTUM",
      reason: `price moved ${ind.momentum >= 0 ? "+" : ""}${ind.momentum.toFixed(2)} USD in ${cfg.momentumLookback} ticks (threshold ${cfg.momentumThresholdUSD.toFixed(2)})`,
    };
  }

  return { signal, diff, momentumHot };
}
