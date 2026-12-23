import {
  MAX_CANDLES,
  MAX_LOG,
  MAX_TICKS,
  SPIKE_TICKS,
  START_BALANCE_GBP,
  START_PRICE,
  TICKS_PER_CANDLE,
} from "./constants";
import { equityGBP, fmtGBP, fmtSignedGBP, pnlGBP } from "./accounting";
import { checkOrder, dailyLossBreached } from "./guardrails";
import { nextPrice } from "./price";
import { computeIndicators, evaluateSignal } from "./strategy";
import type { Config, LogTag, SimState, Side } from "./types";

function stamp(): string {
  const d = new Date();
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

/** Engine functions mutate a draft copy; callers pass a cloned state. */
function log(s: SimState, tag: LogTag, message: string) {
  s.log.push({ id: s.nextLogId++, time: stamp(), tag, message });
  if (s.log.length > MAX_LOG) s.log.splice(0, s.log.length - MAX_LOG);
}

function clone(s: SimState): SimState {
  return {
    ...s,
    ticks: s.ticks.slice(),
    candles: s.candles.map((c) => ({ ...c })),
    log: s.log.slice(),
    position: s.position ? { ...s.position } : null,
    indicators: { ...s.indicators },
  };
}

export function createInitialState(seed = Date.now() % 2147483647): SimState {
  const s: SimState = {
    running: false,
    halted: false,
    haltReason: null,
    tick: 0,
    price: START_PRICE,
    ticks: [START_PRICE],
    candles: [{ open: START_PRICE, high: START_PRICE, low: START_PRICE, close: START_PRICE, spike: false }],
    indicators: { fast: null, slow: null, momentum: null },
    prevDiff: null,
    prevMomentumHot: false,
    position: null,
    startBalance: START_BALANCE_GBP,
    balance: START_BALANCE_GBP,
    wins: 0,
    losses: 0,
    blocked: 0,
    executed: 0,
    lastExecTick: null,
    spikeTicksLeft: 0,
    spikeDir: 1,
    log: [],
    nextLogId: 1,
    rng: seed,
    killFlashKey: 0,
  };
  log(s, "INFO", `BLACKBOX.XAU session ready. Virtual balance ${fmtGBP(START_BALANCE_GBP)}. XAUUSD mock feed at ${START_PRICE.toFixed(2)}. No broker connected.`);
  return s;
}

function closePosition(s: SimState, reason: string) {
  const pos = s.position;
  if (!pos) return;
  const pl = pnlGBP(pos, s.price);
  s.balance += pl;
  if (pl >= 0) s.wins++;
  else s.losses++;
  s.position = null;
  log(s, "CLOSED", `${pos.side} ${pos.lots.toFixed(2)} @ ${pos.entry.toFixed(2)} -> ${s.price.toFixed(2)}  P/L ${fmtSignedGBP(pl)}  (${reason})`);
}

function halt(s: SimState, reason: string) {
  if (s.position) closePosition(s, "force-closed by kill switch");
  s.halted = true;
  s.running = false;
  s.haltReason = reason;
  s.killFlashKey++;
  log(s, "KILL SWITCH TRIGGERED", `${reason}. All positions closed, bot halted, controls locked until Reset.`);
}

function tryOrder(s: SimState, cfg: Config, side: Side, lots: number, source: string, why: string): boolean {
  const d = checkOrder(s, cfg, side, lots);
  if (!d.allowed) {
    s.blocked++;
    log(s, d.tag!, `${source} ${side} ${lots.toFixed(2)} refused: ${d.reason}`);
    return false;
  }
  // Only reachable with a position open when the anti-loop blocker is off.
  if (s.position && s.position.side !== side) closePosition(s, `replaced by a ${side} order`);
  const open = s.position;
  if (open) {
    const total = Math.round((open.lots + lots) * 100) / 100;
    s.position = { ...open, lots: total, entry: (open.entry * open.lots + s.price * lots) / total };
  } else {
    s.position = { side, lots, entry: s.price, openedAtTick: s.tick, source };
  }
  s.lastExecTick = s.tick;
  s.executed++;
  log(s, "EXECUTED", `${source} ${side} ${lots.toFixed(2)} lots @ ${s.price.toFixed(2)}  (${why})`);
  return true;
}

/** Halts if equity has fallen past the daily loss limit. */
function enforceDailyLoss(s: SimState, cfg: Config): boolean {
  const dl = dailyLossBreached(s, cfg);
  if (s.halted || !dl.breached) return false;
  halt(s, `Daily loss limit hit: equity drawdown ${fmtGBP(dl.drawdown)} >= limit ${fmtGBP(cfg.maxDailyLossGBP)}`);
  return true;
}

/** One simulation tick: price, indicators, risk checks, exits, then signals. */
export function step(prev: SimState, cfg: Config): SimState {
  if (!prev.running || prev.halted) return prev;
  const s = clone(prev);
  s.tick++;

  const np = nextPrice(s.price, s.rng, s.spikeTicksLeft, s.spikeDir, SPIKE_TICKS);
  const inSpike = s.spikeTicksLeft > 0;
  s.price = np.price;
  s.rng = np.rng;
  if (s.spikeTicksLeft > 0) {
    s.spikeTicksLeft--;
    if (s.spikeTicksLeft === 0) log(s, "INFO", "News spike volatility window ended.");
  }

  s.ticks.push(s.price);
  if (s.ticks.length > MAX_TICKS) s.ticks.shift();

  if (s.tick % TICKS_PER_CANDLE === 0) {
    s.candles.push({ open: s.price, high: s.price, low: s.price, close: s.price, spike: inSpike });
    if (s.candles.length > MAX_CANDLES) s.candles.shift();
  } else {
    const c = s.candles[s.candles.length - 1];
    c.close = s.price;
    c.high = Math.max(c.high, s.price);
    c.low = Math.min(c.low, s.price);
    c.spike = c.spike || inSpike;
  }

  // 1. Daily loss kill switch (equity including open P/L)
  if (enforceDailyLoss(s, cfg)) return s;

  // 2. Exits: stop-loss / take-profit in USD price distance
  if (s.position) {
    const dir = s.position.side === "BUY" ? 1 : -1;
    const move = (s.price - s.position.entry) * dir;
    if (move <= -cfg.stopLossUSD) closePosition(s, `stop-loss: ${move.toFixed(2)} USD against entry`);
    else if (move >= cfg.takeProfitUSD) closePosition(s, `take-profit: +${move.toFixed(2)} USD`);
  }

  // 3. Signals
  s.indicators = computeIndicators(s.ticks, cfg);
  const r = evaluateSignal(s.indicators, s.prevDiff, s.prevMomentumHot, cfg);
  s.prevDiff = r.diff;
  s.prevMomentumHot = r.momentumHot;
  // A stop-loss exit can lock in a loss past the limit.
  if (enforceDailyLoss(s, cfg)) return s;
  if (r.signal) {
    const sig = r.signal;
    log(s, "SIGNAL", `${sig.rule} -> ${sig.side}: ${sig.reason}`);
    if (s.position && s.position.side !== sig.side) {
      closePosition(s, `signal reversed to ${sig.side}`);
    }
    tryOrder(s, cfg, sig.side, cfg.requestedLots, "BOT", sig.rule);
  }
  return s;
}

export function start(prev: SimState): SimState {
  if (prev.halted || prev.running) return prev;
  const s = clone(prev);
  s.running = true;
  log(s, "INFO", "Simulation started. Rules are evaluated every 250 ms tick.");
  return s;
}

export function pause(prev: SimState): SimState {
  if (!prev.running) return prev;
  const s = clone(prev);
  s.running = false;
  log(s, "INFO", "Simulation paused. Open position (if any) is held.");
  return s;
}

export function newsSpike(prev: SimState): SimState {
  if (prev.halted) return prev;
  const s = clone(prev);
  // Stress test: push against the open position when there is one.
  let dir: 1 | -1;
  if (s.position) dir = s.position.side === "BUY" ? -1 : 1;
  else {
    dir = s.rng % 2 === 0 ? 1 : -1;
  }
  s.spikeDir = dir;
  s.spikeTicksLeft = SPIKE_TICKS;
  log(
    s,
    "INFO",
    `NEWS SPIKE injected: volatility x6, ${dir > 0 ? "upward" : "downward"} shock for ${(SPIKE_TICKS * 0.25).toFixed(0)}s${s.position ? " (worst case: against the open position)" : ""}.`,
  );
  if (!s.running) {
    s.running = true;
    log(s, "INFO", "Simulation auto-started to play the spike.");
  }
  return s;
}

export function emergencyStop(prev: SimState): SimState {
  if (prev.halted) return prev;
  const s = clone(prev);
  halt(s, "Manual EMERGENCY STOP pressed by operator");
  return s;
}

export function manualOrder(prev: SimState, cfg: Config, side: Side, count = 1): SimState {
  const s = clone(prev);
  if (count > 1) log(s, "INFO", `Runaway loop simulated: firing ${count} identical ${side} orders in the same tick.`);
  if (enforceDailyLoss(s, cfg)) return s;
  for (let i = 0; i < count; i++) {
    tryOrder(s, cfg, side, cfg.requestedLots, count > 1 ? `LOOP#${i + 1}` : "MANUAL", "operator order");
  }
  return s;
}

export function closeManual(prev: SimState, cfg: Config): SimState {
  if (!prev.position || prev.halted) return prev;
  const s = clone(prev);
  closePosition(s, "closed manually by operator");
  enforceDailyLoss(s, cfg);
  return s;
}

export function logConfigChange(prev: SimState, message: string): SimState {
  const s = clone(prev);
  log(s, "INFO", message);
  return s;
}

export function currentEquity(s: SimState): number {
  return equityGBP(s.balance, s.position, s.price);
}
