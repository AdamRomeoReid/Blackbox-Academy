import { TICK_MS } from "./constants";
import { equityGBP } from "./accounting";
import type { Config, LogTag, Side, SimState } from "./types";

export interface GuardDecision {
  allowed: boolean;
  tag?: LogTag;
  reason?: string;
}

/**
 * Pre-trade checks. Every order (bot or manual) passes through here inside
 * the engine, so the UI cannot bypass a guardrail.
 */
export function checkOrder(state: SimState, cfg: Config, side: Side, lots: number): GuardDecision {
  if (state.halted) {
    return { allowed: false, tag: "BLOCKED - HALTED", reason: `bot is halted (${state.haltReason ?? "kill switch"}); press Reset to unlock` };
  }
  if (cfg.antiLoopEnabled) {
    if (state.position) {
      return {
        allowed: false,
        tag: "BLOCKED - ANTI-LOOP",
        reason: `stacked order refused: ${state.position.side} ${state.position.lots.toFixed(2)} already open`,
      };
    }
    if (state.lastExecTick !== null) {
      const elapsed = ((state.tick - state.lastExecTick) * TICK_MS) / 1000;
      if (elapsed < cfg.cooldownSec) {
        return {
          allowed: false,
          tag: "BLOCKED - ANTI-LOOP",
          reason: `last order ${elapsed.toFixed(2)}s ago, cooldown is ${cfg.cooldownSec}s`,
        };
      }
    }
  }
  // The cap applies to total exposure, so same-side orders cannot stack past it.
  const exposure = lots + (state.position?.side === side ? state.position.lots : 0);
  if (cfg.sizeCapEnabled && exposure > cfg.maxLots + 1e-9) {
    return {
      allowed: false,
      tag: "BLOCKED - SIZE CAP",
      reason: `total exposure of ${exposure.toFixed(2)} lots would exceed cap of ${cfg.maxLots.toFixed(2)} lots`,
    };
  }
  return { allowed: true };
}

/** Daily loss check on equity including open P/L. */
export function dailyLossBreached(state: SimState, cfg: Config): { breached: boolean; drawdown: number } {
  const drawdown = state.startBalance - equityGBP(state.balance, state.position, state.price);
  return { breached: cfg.killSwitchEnabled && drawdown >= cfg.maxDailyLossGBP, drawdown };
}
