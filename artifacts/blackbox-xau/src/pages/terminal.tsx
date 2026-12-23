import { useSimulator } from "@/hooks/use-simulator";
import { PriceChart } from "@/components/bb/price-chart";
import { AuditLog } from "@/components/bb/audit-log";
import { Metrics } from "@/components/bb/metrics";
import { RulesPanel } from "@/components/bb/rules-panel";
import { GuardrailsPanel } from "@/components/bb/guardrails-panel";
import { RealityCheck } from "@/components/bb/reality-check";
import { Btn } from "@/components/bb/controls";
import { MOCK_GBPUSD } from "@/engine/constants";

export default function Terminal() {
  const { state, config, setConfig, actions } = useSimulator();
  const locked = state.halted;
  const first = state.candles[0]?.open ?? state.price;
  const change = state.price - first;
  const status = state.halted ? "HALTED" : state.running ? "RUNNING" : "PAUSED";
  const statusClass = state.halted
    ? "text-[hsl(var(--bb-crimson))]"
    : state.running
      ? "text-[hsl(var(--bb-emerald))]"
      : "text-[hsl(var(--bb-amber))]";

  return (
    <div className="min-h-[100dvh] bg-[#0b0e14] text-foreground">
      {/* Persistent simulation banner */}
      <div className="sticky top-0 z-50" data-testid="banner-simulation">
        <div className="banner-stripe h-1" />
        <div className="bg-[#1a1408] border-b border-[hsl(var(--bb-amber)/0.5)] px-3 py-1.5 text-center font-mono text-[11px] sm:text-xs font-bold tracking-[0.12em] text-[hsl(var(--bb-amber))]">
          SIMULATION / DEMO ONLY — NO LIVE BROKER CONNECTED
        </div>
      </div>

      {state.halted && (
        <div key={state.killFlashKey} className="kill-flash fixed inset-0 bg-[hsl(var(--bb-crimson))] pointer-events-none z-40" />
      )}

      <div className="max-w-[1480px] mx-auto px-3 sm:px-5 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-3 py-4">
          <div>
            <h1 className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight leading-none" data-testid="text-logo">
              <span className="text-[#f4f6fa]">BLACKBOX</span>
              <span className="text-[#f5b82e]">.XAU</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">Offline XAUUSD Bot &amp; Risk Guardrail Lab</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`font-mono text-xs font-bold tracking-[0.14em] ${statusClass}`} data-testid="status-bot">
              <span className={state.running ? "blink" : ""}>&#9679;</span> BOT {status}
            </span>
            <RealityCheck />
          </div>
        </header>

        {state.halted && (
          <div className="mb-3 border-2 border-[hsl(var(--bb-crimson))] bg-[hsl(var(--bb-crimson)/0.12)] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2" data-testid="alert-halted">
            <div>
              <p className="font-mono text-sm font-extrabold tracking-[0.12em] text-[hsl(var(--bb-crimson))]">KILL SWITCH TRIGGERED — CONTROLS LOCKED</p>
              <p className="font-mono text-[11px] text-foreground/80 mt-0.5">{state.haltReason}</p>
            </div>
            <Btn tone="crimson" onClick={actions.reset} testId="button-reset-unlock">Reset to unlock</Btn>
          </div>
        )}

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-3 min-w-0">
            <Metrics state={state} config={config} />

            <section className="panel">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 pt-2.5">
                <div className="flex items-baseline gap-3">
                  <span className="panel-head">XAUUSD · MOCK FEED</span>
                  <span className="font-mono text-2xl font-bold text-[hsl(var(--bb-gold))]" data-testid="text-price">{state.price.toFixed(2)}</span>
                  <span className={`font-mono text-xs ${change >= 0 ? "text-[hsl(var(--bb-emerald))]" : "text-[hsl(var(--bb-crimson))]"}`}>
                    {change >= 0 ? "+" : ""}{change.toFixed(2)}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground" data-testid="text-fx-rate">
                  MOCK FX GBPUSD {MOCK_GBPUSD.toFixed(2)} (fixed) · 1 lot = 100 oz
                </span>
              </div>
              <div className="h-[240px] sm:h-[320px] px-1 pt-2">
                <PriceChart
                  candles={state.candles}
                  ticks={state.ticks}
                  fastPeriod={config.fastPeriod}
                  slowPeriod={config.slowPeriod}
                  position={state.position}
                  price={state.price}
                  spiking={state.spikeTicksLeft > 0}
                />
              </div>
              <div className="border-t border-border p-2.5 flex flex-wrap gap-2">
                {state.running ? (
                  <Btn onClick={actions.pause} disabled={locked} tone="amber" testId="button-pause">Pause</Btn>
                ) : (
                  <Btn onClick={actions.start} disabled={locked} tone="emerald" testId="button-start">Start</Btn>
                )}
                <Btn onClick={actions.reset} testId="button-reset">Reset Simulation</Btn>
                <Btn onClick={actions.spike} disabled={locked} tone="amber" testId="button-news-spike" className="sm:ml-auto">Simulate News Spike</Btn>
              </div>
              <div className="border-t border-border p-2.5 flex flex-wrap items-center gap-2">
                <span className="panel-head w-full sm:w-auto sm:mr-1">Manual / Stress</span>
                <Btn onClick={() => actions.order("BUY")} disabled={locked} tone="emerald" testId="button-manual-buy">Buy {config.requestedLots.toFixed(2)}</Btn>
                <Btn onClick={() => actions.order("SELL")} disabled={locked} tone="crimson" testId="button-manual-sell">Sell {config.requestedLots.toFixed(2)}</Btn>
                <Btn onClick={actions.close} disabled={locked || !state.position} testId="button-close-position">Close</Btn>
                <Btn onClick={() => actions.order("BUY", 3)} disabled={locked} tone="amber" testId="button-loop-burst">Fire Loop x3</Btn>
                <span className="font-mono text-[11px] text-muted-foreground w-full sm:w-auto sm:ml-auto" data-testid="text-position">
                  {state.position
                    ? `OPEN ${state.position.side} ${state.position.lots.toFixed(2)} @ ${state.position.entry.toFixed(2)} (${state.position.source})`
                    : "FLAT · no open position"}
                </span>
              </div>
            </section>

            <div className="h-[340px] lg:h-[300px]">
              <AuditLog entries={state.log} />
            </div>
          </div>

          <aside className="space-y-3">
            <GuardrailsPanel config={config} setConfig={setConfig} locked={locked} onEmergency={actions.emergency} />
            <RulesPanel state={state} config={config} setConfig={setConfig} locked={locked} />
          </aside>
        </div>

        <footer className="mt-6 font-mono text-[10px] text-muted-foreground text-center leading-relaxed">
          BLACKBOX.XAU · educational simulation · synthetic prices · no API keys, no broker login, no live orders · not financial advice
        </footer>
      </div>
    </div>
  );
}
