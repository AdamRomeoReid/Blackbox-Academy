import type { Config } from "./types";

/** Simulation clock: one tick every 250 ms. */
export const TICK_MS = 250;
/** Ticks aggregated into one candle (2 s candles). */
export const TICKS_PER_CANDLE = 8;
export const MAX_CANDLES = 72;
export const MAX_TICKS = 240;
export const MAX_LOG = 300;

export const START_PRICE = 3580.0;
export const START_BALANCE_GBP = 500;
/** Standard contract size for spot gold: 1 lot = 100 troy oz. */
export const OZ_PER_LOT = 100;
/** Fixed mock FX rate used to convert USD P/L into GBP. Not live data. */
export const MOCK_GBPUSD = 1.27;

/** Normal per-tick volatility (USD) and news-spike settings. */
export const BASE_VOL = 0.42;
export const SPIKE_TICKS = 16;
export const SPIKE_VOL = 2.6;
export const SPIKE_DRIFT = 2.1;

export const DEFAULT_CONFIG: Config = {
  maEnabled: true,
  fastPeriod: 8,
  slowPeriod: 21,
  momentumEnabled: true,
  momentumLookback: 10,
  momentumThresholdUSD: 2.5,
  stopLossUSD: 8,
  takeProfitUSD: 6,
  requestedLots: 0.05,

  killSwitchEnabled: true,
  maxDailyLossGBP: 25,
  antiLoopEnabled: true,
  cooldownSec: 5,
  sizeCapEnabled: true,
  maxLots: 0.05,
};
