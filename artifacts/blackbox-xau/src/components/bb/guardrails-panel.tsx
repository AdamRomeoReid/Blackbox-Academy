import { Range, Row, Toggle } from "./controls";
import { fmtGBP, usdMoveForGBP } from "@/engine/accounting";
import type { Config } from "@/engine/types";

type SetCfg = <K extends keyof Config>(key: K, value: Config[K], note?: string) => void;

export function GuardrailsPanel({ config, setConfig, locked, onEmergency }: { config: Config; setConfig: SetCfg; locked: boolean; onEmergency: () => void }) {
  const move = usdMoveForGBP(config.maxDailyLossGBP, Math.min(config.requestedLots, config.sizeCapEnabled ? config.maxLots : config.requestedLots));
  return (
    <section className="panel p-3 space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="panel-head">Security Guardrails</h2>
        <span className="font-mono text-[10px] text-muted-foreground">enforced in engine</span>
      </div>

      <div className="space-y-2">
        <Row>
          <p className="text-sm font-semibold">Max Daily Loss Kill Switch</p>
          <Toggle on={config.killSwitchEnabled} disabled={locked} label="Daily loss kill switch" testId="toggle-kill-switch" onChange={(v) => setConfig("killSwitchEnabled", v, `Guardrail DAILY LOSS KILL SWITCH ${v ? "armed" : "DISARMED"}.`)} />
        </Row>
        <Range label="Limit (equity incl. open P/L)" value={config.maxDailyLossGBP} min={5} max={100} step={5} display={fmtGBP(config.maxDailyLossGBP)} disabled={locked || !config.killSwitchEnabled} testId="slider-max-daily-loss" onChange={(v) => setConfig("maxDailyLossGBP", v)} />
        <p className="font-mono text-[10px] text-muted-foreground">= about {move.toFixed(2)} USD adverse move at the active size</p>
      </div>

      <div className="space-y-2">
        <Row>
          <p className="text-sm font-semibold">Anti-Loop / Duplicate Blocker</p>
          <Toggle on={config.antiLoopEnabled} disabled={locked} label="Anti-loop blocker" testId="toggle-anti-loop" onChange={(v) => setConfig("antiLoopEnabled", v, `Guardrail ANTI-LOOP ${v ? "armed" : "DISARMED"}.`)} />
        </Row>
        <Range label="Cooldown between orders" value={config.cooldownSec} min={1} max={30} step={1} display={`${config.cooldownSec}s`} disabled={locked || !config.antiLoopEnabled} testId="slider-cooldown" onChange={(v) => setConfig("cooldownSec", v)} />
        <p className="font-mono text-[10px] text-muted-foreground">also refuses stacking while a position is open</p>
      </div>

      <div className="space-y-2">
        <Row>
          <p className="text-sm font-semibold">Max Position Size Cap</p>
          <Toggle on={config.sizeCapEnabled} disabled={locked} label="Size cap" testId="toggle-size-cap" onChange={(v) => setConfig("sizeCapEnabled", v, `Guardrail SIZE CAP ${v ? "armed" : "DISARMED"}.`)} />
        </Row>
        <Range label="Max total open lots" value={config.maxLots} min={0.01} max={0.2} step={0.01} display={`${config.maxLots.toFixed(2)} lots`} disabled={locked || !config.sizeCapEnabled} testId="slider-max-lots" onChange={(v) => setConfig("maxLots", v)} />
      </div>

      <button
        type="button"
        onClick={onEmergency}
        disabled={locked}
        data-testid="button-emergency-stop"
        className="w-full min-h-[56px] bg-[hsl(var(--bb-crimson))] text-[#fff5f6] font-mono font-extrabold tracking-[0.12em] text-sm border-2 border-[hsl(350_82%_68%)] active:translate-y-px transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
      >
        EMERGENCY STOP (KILL SWITCH)
      </button>
    </section>
  );
}
