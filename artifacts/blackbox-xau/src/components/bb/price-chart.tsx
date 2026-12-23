import { useMemo } from "react";
import type { Candle, Position } from "@/engine/types";

interface Props {
  candles: Candle[];
  ticks: number[];
  fastPeriod: number;
  slowPeriod: number;
  position: Position | null;
  price: number;
  spiking: boolean;
}

const W = 720;
const H = 300;
const SLOTS = 72;

function smaSeries(values: number[], period: number) {
  const out: (number | null)[] = [];
  let sum = 0;
  values.forEach((v, i) => {
    sum += v;
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  });
  return out;
}

export function PriceChart({ candles, ticks, fastPeriod, slowPeriod, position, price, spiking }: Props) {
  const view = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    candles.forEach((c) => {
      lo = Math.min(lo, c.low);
      hi = Math.max(hi, c.high);
    });
    if (position) {
      lo = Math.min(lo, position.entry);
      hi = Math.max(hi, position.entry);
    }
    const pad = Math.max(1.5, (hi - lo) * 0.12);
    lo -= pad;
    hi += pad;
    const y = (p: number) => H - ((p - lo) / (hi - lo)) * H;
    const slotW = W / SLOTS;
    const offset = SLOTS - candles.length;

    // SMA lines drawn over the recent tick stream mapped onto the candle x-axis
    const tickX = (i: number, n: number) => {
      const span = Math.min(n, candles.length * 8);
      const startX = (SLOTS - span / 8) * slotW;
      return startX + ((i - (n - span)) / 8) * slotW;
    };
    const line = (series: (number | null)[]) => {
      const n = series.length;
      const pts: string[] = [];
      series.forEach((v, i) => {
        if (v === null) return;
        const x = tickX(i, n);
        if (x < 0) return;
        pts.push(`${x.toFixed(1)},${y(v).toFixed(1)}`);
      });
      return pts.join(" ");
    };
    const grid = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 5);
    return { y, slotW, offset, fast: line(smaSeries(ticks, fastPeriod)), slow: line(smaSeries(ticks, slowPeriod)), grid, lo, hi };
  }, [candles, ticks, fastPeriod, slowPeriod, position]);

  const { y, slotW, offset } = view;
  const priceY = (y(price) / H) * 100;
  const entryY = position ? (y(position.entry) / H) * 100 : null;

  return (
    <div className="relative w-full h-full min-h-[220px]" data-testid="chart-price">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        {view.grid.map((g) => (
          <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} stroke="hsl(220 16% 15%)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
        ))}
        {candles.map((c, i) => {
          const x = (offset + i) * slotW + slotW / 2;
          const up = c.close >= c.open;
          const color = c.spike ? "hsl(38 95% 56%)" : up ? "hsl(156 84% 48%)" : "hsl(350 82% 54%)";
          const top = y(Math.max(c.open, c.close));
          const bh = Math.max(1.2, Math.abs(y(c.open) - y(c.close)));
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} stroke={color} vectorEffect="non-scaling-stroke" />
              <rect x={x - slotW * 0.32} width={slotW * 0.64} y={top} height={bh} fill={up ? color : color} fillOpacity={up ? 0.25 : 0.9} stroke={color} vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
        <polyline points={view.slow} fill="none" stroke="hsl(199 80% 60%)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" opacity={0.8} />
        <polyline points={view.fast} fill="none" stroke="hsl(41 91% 57%)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>

      {/* price axis labels */}
      <div className="absolute inset-y-0 right-0 pointer-events-none font-mono text-[10px] text-muted-foreground">
        {view.grid.map((g) => (
          <div key={g} className="absolute right-1 -translate-y-1/2" style={{ top: `${(y(g) / H) * 100}%` }}>
            {g.toFixed(2)}
          </div>
        ))}
      </div>

      {entryY !== null && position && (
        <div className="absolute left-0 right-0 pointer-events-none" style={{ top: `${entryY}%` }}>
          <div className="border-t border-dashed border-foreground/40" />
          <span className="absolute left-1 -top-4 font-mono text-[10px] text-foreground/70">
            ENTRY {position.side} {position.entry.toFixed(2)}
          </span>
        </div>
      )}

      <div className="absolute right-0 pointer-events-none -translate-y-1/2 transition-transform" style={{ top: `${Math.min(97, Math.max(3, priceY))}%` }}>
        <span className={`font-mono text-[11px] font-semibold px-1.5 py-0.5 ${spiking ? "bg-[hsl(var(--bb-amber))]" : "bg-[hsl(var(--bb-gold))]"} text-[#0b0e14]`}>
          {price.toFixed(2)}
        </span>
      </div>

      <div className="absolute left-2 top-2 flex gap-3 font-mono text-[10px] pointer-events-none">
        <span className="text-[hsl(var(--bb-gold))]">SMA{fastPeriod}</span>
        <span className="text-[hsl(199_80%_60%)]">SMA{slowPeriod}</span>
        {spiking && <span className="text-[hsl(var(--bb-amber))] blink">NEWS SPIKE</span>}
      </div>
    </div>
  );
}
