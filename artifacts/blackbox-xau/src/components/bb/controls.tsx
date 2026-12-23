import type { ReactNode } from "react";

export function Toggle({ on, onChange, disabled, label, testId }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string; testId: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      data-testid={testId}
      className={`font-mono text-[10px] font-semibold w-12 py-1 border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        on
          ? "border-[hsl(var(--bb-emerald))] text-[hsl(var(--bb-emerald))] bg-[hsl(var(--bb-emerald)/0.1)]"
          : "border-border text-muted-foreground"
      }`}
    >
      {on ? "ON" : "OFF"}
    </button>
  );
}

export function Range({
  value,
  min,
  max,
  step,
  onChange,
  disabled,
  label,
  display,
  testId,
  tone = "emerald",
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  label: string;
  display: string;
  testId: string;
  tone?: "emerald" | "amber" | "gold";
}) {
  const color = tone === "amber" ? "hsl(38 95% 56%)" : tone === "gold" ? "hsl(41 91% 57%)" : "hsl(156 84% 48%)";
  return (
    <label className="block">
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-mono text-sm font-semibold" style={{ color }} data-testid={`${testId}-value`}>
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-6 disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ accentColor: color }}
        data-testid={testId}
      />
    </label>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-between gap-3">{children}</div>;
}

export function Btn({
  children,
  onClick,
  disabled,
  tone = "default",
  testId,
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "default" | "emerald" | "amber" | "crimson";
  testId: string;
  className?: string;
}) {
  const tones = {
    default: "border-border text-foreground hover:bg-white/[0.04]",
    emerald: "border-[hsl(var(--bb-emerald)/0.6)] text-[hsl(var(--bb-emerald))] hover:bg-[hsl(var(--bb-emerald)/0.1)]",
    amber: "border-[hsl(var(--bb-amber)/0.6)] text-[hsl(var(--bb-amber))] hover:bg-[hsl(var(--bb-amber)/0.1)]",
    crimson: "border-[hsl(var(--bb-crimson)/0.6)] text-[hsl(var(--bb-crimson))] hover:bg-[hsl(var(--bb-crimson)/0.1)]",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`font-mono text-[11px] font-semibold tracking-[0.08em] uppercase border px-3 py-2 min-h-[40px] transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  );
}
