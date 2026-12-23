import { fmtGBP, fmtSignedGBP, pnlGBP } from "@/engine/accounting";
import { currentEquity } from "@/engine/engine";
import type { Config, SimState } from "@/engine/types";

export function Metrics({ state, config }: { state: SimState; config: Config }) {
  const equity = currentEquity(state);
  const open = pnlGBP(state.position, state.price);
  const drawdown = Math.max(0, state.startBalance - equity);
  const pct = Math.min(100, (drawdown / config.maxDailyLossGBP) * 100);
  const tone = (v: number) => (v > 0.004 ? "text-[hsl(var(--bb-emerald))]" : v < -0.004 ? "text-[hsl(var(--bb-crimson))]" : "text-foreground");
  const barColor = pct >= 80 ? "bg-[hsl(var(--bb-crimson))]" : pct >= 50 ? "bg-[hsl(var(--bb-amber))]" : "bg-[hsl(var(--bb-emerald))]";

  const cells = [
    { k: "Start Balance", v: fmtGBP(state.startBalance), c: "text-muted-foreground", id: "start-balance" },
    { k: "Equity", v: fmtGBP(equity), c: tone(equity - state.startBalance), id: "equity" },
    { k: "Open P/L", v: fmtSignedGBP(open), c: tone(open), id: "open-pl" },
    { k: "Win / Loss", v: `${state.wins} / ${state.losses}`, c: "text-foreground", id: "win-loss" },
    { k: "Blocked", v: String(state.blocked), c: state.blocked ? "text-[hsl(var(--bb-amber))]" : "text-foreground", id: "blocked" },
  ];

  return (
    <section className="panel">
      <div className="grid grid-cols-2 sm:grid-cols-5 divide-border">
        {cells.map((c, i) => (
          <div key={c.k} className={`px-3 py-2.5 border-border ${i < 4 ? "border-b sm:border-b-0" : ""} ${i % 2 === 0 ? "border-r" : "sm:border-r"} ${i === 4 ? "col-span-2 sm:col-span-1 border-r-0" : ""}`}>
            <div className="panel-head text-[10px]">{c.k === "Blocked" ? "Trades Blocked" : c.k}</div>
            <div className={`font-mono text-lg sm:text-xl font-semibold mt-0.5 ${c.c}`} data-testid={`text-${c.id}`}>
              {c.v}
            </div>
          </div>
        ))}
      </div>
      <div className="px-3 py-2 border-t border-border">
        <div className="flex justify-between font-mono text-[10px] text-muted-foreground mb-1">
          <span>DAILY LOSS USED {fmtGBP(drawdown)} / {fmtGBP(config.maxDailyLossGBP)}</span>
          <span>{config.killSwitchEnabled ? `${pct.toFixed(0)}%` : "KILL SWITCH OFF"}</span>
        </div>
        <div className="h-1.5 bg-muted overflow-hidden">
          <div className={`h-full origin-left transition-transform duration-200 ${barColor}`} style={{ transform: `scaleX(${pct / 100})` }} data-testid="bar-daily-loss" />
        </div>
      </div>
    </section>
  );
}
