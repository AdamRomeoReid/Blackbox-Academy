# BLACKBOX.XAU

**Offline XAUUSD Bot & Risk Guardrail Lab**

> SIMULATION / DEMO ONLY — NO LIVE BROKER CONNECTED

BLACKBOX.XAU is a dark-mode, browser-only simulator of a Spot Gold (XAUUSD) trading bot. It shows two things that social-media "AI bot" clips rarely do:

1. A trading bot is just deterministic math (moving averages and momentum), not magic.
2. What actually protects an account is guardrails: kill switches, rate limits, size caps and zero hardcoded secrets.

Everything runs client-side. Prices are synthetic, money is virtual, and there are no API keys, broker logins, or network calls for data.

## Features

- **Persistent simulation banner** that stays pinned on every screen size.
- **Live mock market**: a candlestick XAUUSD feed starting at 3580.00 (250 ms ticks, 2 s candles) with SMA overlays, Start / Pause / Reset controls and a **Simulate News Spike** button that injects a sharp volatility burst (pushed against any open position as a worst-case stress test).
- **Toggleable rule engine**:
  - MA crossover: BUY when SMA8 crosses above SMA21, SELL when it crosses below.
  - Momentum: fires when price moves at least 2.50 USD over 10 ticks.
  - Current indicator values are shown live so viewers can follow the math.
  - Exits: 8.00 USD stop-loss, 6.00 USD take-profit, or opposite signal.
- **Security guardrails** (adjustable, enforced in the engine).
- **Manual stress tools**: Buy / Sell / Close, a requested lot-size slider that can exceed the cap, and **Fire Loop x3** which sends three identical orders in the same tick, like a buggy bot stuck in a loop.
- **Account metrics** in GBP: Starting Balance (500 virtual), Equity, Open P/L, Win/Loss, Trades Blocked, and a daily-loss usage bar.
- **Terminal audit log** (`BLACKBOX.XAU // AUDIT LOG`) with timestamped tags: `[SIGNAL]`, `[EXECUTED]`, `[CLOSED]`, `[BLOCKED - ANTI-LOOP]`, `[BLOCKED - SIZE CAP]`, `[BLOCKED - HALTED]`, `[KILL SWITCH TRIGGERED]`, `[INFO]`. Every line includes a reason.
- **Reality Check** modal: three short points on demo-account results, hidden grid risk and paid scripts, and why guardrails matter.

## Accounting

- Account currency: GBP. Instrument price: USD.
- 1 lot = 100 oz, so P/L (USD) = price move x lots x 100.
- USD is converted with a **fixed, labelled mock rate of GBPUSD 1.27**. It is not live data.
- At the default 0.05 lots, a 1.00 USD move is about 3.94 GBP, so a roughly 6.35 USD adverse move trips the 25 GBP daily limit. One news spike is usually enough.

## How the guardrails work

All checks live in `src/engine/guardrails.ts` and run inside the engine (`src/engine/engine.ts`) for every order, bot or manual. The UI cannot skip them.

| Guardrail | Default | Behaviour |
| --- | --- | --- |
| Max Daily Loss Kill Switch | 25 GBP | Checked every tick against **equity including open P/L**. On breach: force-closes the position, halts the bot, locks every control until Reset. |
| Anti-Loop / Duplicate Order Blocker | 5 s | Refuses a new order within the cooldown since the last executed order, and refuses stacking while a position is already open. Logged as `[BLOCKED - ANTI-LOOP]`. |
| Max Position Size Cap | 0.05 lots | Refuses any order larger than the cap. Logged as `[BLOCKED - SIZE CAP]`. |
| EMERGENCY STOP (KILL SWITCH) | manual | Same halt and lock as the daily-loss switch. |

Every refusal increments **Trades Blocked**. Orders attempted while halted are logged as `[BLOCKED - HALTED]`. **Reset** restores the balance, metrics, chart and log, and unlocks the controls.

### Demo script (about 60 seconds)

1. Press **Start** and watch `[SIGNAL]` and `[EXECUTED]` lines appear.
2. Press **Fire Loop x3**: one order may fill, the rest are blocked by anti-loop.
3. Drag **Requested order size** above 0.05 and press **Buy**: blocked by the size cap.
4. With a position open, press **Simulate News Spike** and watch the daily-loss bar fill until the kill switch fires and the controls lock.
5. Press **Reset**, then try the red **EMERGENCY STOP**.

## Project structure

```
src/engine/        pure TypeScript, no React
  constants.ts     defaults, FX rate, tick timing
  price.ts         seeded random walk + news spike
  strategy.ts      SMA, momentum, signal edges
  guardrails.ts    pre-trade checks, daily loss check
  accounting.ts    P/L and equity in GBP
  engine.ts        step / start / pause / spike / stop / orders
src/hooks/use-simulator.ts   React hook driving the engine clock
src/components/bb/           chart, metrics, panels, audit log, reality check
src/pages/terminal.tsx       the lab screen
```

## Running it (pnpm monorepo)

```bash
pnpm install
pnpm --filter @workspace/blackbox-xau run dev
# production build
pnpm --filter @workspace/blackbox-xau run build
```

Fonts (JetBrains Mono, Space Grotesk) are bundled via `@fontsource`, so the app works offline once installed.

## Disclaimer

BLACKBOX.XAU is an educational simulation. Prices are generated randomly and do not reflect the real gold market. No broker is connected, no orders are sent anywhere, and no real money is involved. Nothing here is financial advice.
