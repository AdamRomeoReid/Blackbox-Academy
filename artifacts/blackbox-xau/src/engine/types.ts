export type Side = "BUY" | "SELL";

export type LogTag =
  | "SIGNAL"
  | "EXECUTED"
  | "CLOSED"
  | "BLOCKED - ANTI-LOOP"
  | "BLOCKED - SIZE CAP"
  | "BLOCKED - HALTED"
  | "KILL SWITCH TRIGGERED"
  | "INFO";

export interface LogEntry {
  id: number;
  time: string;
  tag: LogTag;
  message: string;
}

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  spike: boolean;
}

export interface Position {
  side: Side;
  lots: number;
  entry: number;
  openedAtTick: number;
  source: string;
}

export interface Config {
  maEnabled: boolean;
  fastPeriod: number;
  slowPeriod: number;
  momentumEnabled: boolean;
  momentumLookback: number;
  momentumThresholdUSD: number;
  stopLossUSD: number;
  takeProfitUSD: number;
  requestedLots: number;

  killSwitchEnabled: boolean;
  maxDailyLossGBP: number;
  antiLoopEnabled: boolean;
  cooldownSec: number;
  sizeCapEnabled: boolean;
  maxLots: number;
}

export interface Indicators {
  fast: number | null;
  slow: number | null;
  momentum: number | null;
}

export interface SimState {
  running: boolean;
  halted: boolean;
  haltReason: string | null;
  tick: number;
  price: number;
  ticks: number[];
  candles: Candle[];
  indicators: Indicators;
  prevDiff: number | null;
  prevMomentumHot: boolean;
  position: Position | null;
  startBalance: number;
  balance: number;
  wins: number;
  losses: number;
  blocked: number;
  executed: number;
  lastExecTick: number | null;
  spikeTicksLeft: number;
  spikeDir: 1 | -1;
  log: LogEntry[];
  nextLogId: number;
  rng: number;
  killFlashKey: number;
}
