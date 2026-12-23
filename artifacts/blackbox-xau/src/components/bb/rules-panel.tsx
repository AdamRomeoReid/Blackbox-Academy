import { Range, Row, Toggle } from "./controls";
import type { Config, SimState } from "@/engine/types";

type SetCfg = <K extends keyof Config>(key: K, value: Config[K], note?: string) => void;

export function RulesPanel({ state, config, setConfig, locked }: { state: SimState; config: Config; setConfig: SetCfg; locked: boolean }) {
  const { fast, slow, momentum } = state.indicators;
  const diff = fast !== null && slow !== null ? fast - slow : null;
  const fmt = (v: number | null, sign = false) => (v === null ? "warming up" : `${sign && v > 0 ? "+" : ""}${v.toFixed(2)}`);

  return (
    <section className="panel p-3 space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="panel-head">Bot Rules</h2>
        <span className="font-mono text-[10px] text-muted-foreground">deterministic, no AI</span>
      </div>

      <div className="space-y-2 border border-border p-2.5">
        <Row>
          <div>
            <p className="text-sm font-semibold">MA Crossover</p>
            <p className="font-mono text-[10px] text-muted-foreground">
              BUY if SMA{config.fastPeriod} crosses above SMA{config.slowPeriod}, SELL if below
            </p>
          </div>
          <Toggle on={config.maEnabled} disabled={locked} label="MA crossover rule" testId="toggle-ma" onChange={(v) => setConfig("maEnabled", v, `Rule MA CROSSOVER ${v ? "enabled" : "disabled"}.`)} />
        </Row>
        <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
          <div><div className="text-muted-foreground text-[10px]">SMA{config.fastPeriod}</div><div className="text-[hsl(var(--bb-gold))]" data-testid="text-sma-fast">{fmt(fast)}</div></div>
          <div><div className="text-muted-foreground text-[10px]">SMA{config.slowPeriod}</div><div className="text-[hsl(199_80%_64%)]" data-testid="text-sma-slow">{fmt(slow)}</div></div>
          <div><div className="text-muted-foreground text-[10px]">FAST-SLOW</div><div className={diff === null ? "" : diff > 0 ? "text-[hsl(var(--bb-emerald))]" : "text-[hsl(var(--bb-crimson))]"} data-testid="text-sma-diff">{fmt(diff, true)}</div></div>
        </div>
      </div>

      <div className="space-y-2 border border-border p-2.5">
        <Row>
          <div>
            <p className="text-sm font-semibold">Momentum Trigger</p>
            <p className="font-mono text-[10px] text-muted-foreground">
              fire if |price - price[{config.momentumLookback} ticks ago]| &gt;= {config.momentumThresholdUSD.toFixed(2)} USD
            </p>
          </div>
          <Toggle on={config.momentumEnabled} disabled={locked} label="Momentum rule" testId="toggle-momentum" onChange={(v) => setConfig("momentumEnabled", v, `Rule MOMENTUM ${v ? "enabled" : "disabled"}.`)} />
        </Row>
        <div className="font-mono text-[11px] flex justify-between">
          <span className="text-muted-foreground">MOMENTUM ({config.momentumLookback})</span>
          <span className={momentum !== null && Math.abs(momentum) >= config.momentumThresholdUSD ? "text-[hsl(var(--bb-amber))]" : ""} data-testid="text-momentum">
            {fmt(momentum, true)} USD
          </span>
        </div>
      </div>

      <div className="font-mono text-[10px] text-muted-foreground leading-relaxed">
        Exits: stop-loss {config.stopLossUSD.toFixed(2)} USD, take-profit {config.takeProfitUSD.toFixed(2)} USD, or opposite signal.
      </div>

      <Range
        label="Requested order size"
        value={config.requestedLots}
        min={0.01}
        max={0.2}
        step={0.01}
        tone={config.sizeCapEnabled && config.requestedLots > config.maxLots ? "amber" : "gold"}
        display={`${config.requestedLots.toFixed(2)} lots`}
        disabled={locked}
        testId="slider-requested-lots"
        onChange={(v) => setConfig("requestedLots", v)}
      />
      {config.sizeCapEnabled && config.requestedLots > config.maxLots && (
        <p className="font-mono text-[10px] text-[hsl(var(--bb-amber))]">Above the {config.maxLots.toFixed(2)} cap: the next order will be BLOCKED.</p>
      )}
    </section>
  );
}
