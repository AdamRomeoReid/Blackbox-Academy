import { useEffect, useRef } from "react";
import type { LogEntry, LogTag } from "@/engine/types";

const TAG_CLASS: Record<LogTag, string> = {
  SIGNAL: "text-[hsl(199_80%_64%)]",
  EXECUTED: "text-[hsl(var(--bb-emerald))]",
  CLOSED: "text-foreground",
  "BLOCKED - ANTI-LOOP": "text-[hsl(var(--bb-amber))]",
  "BLOCKED - SIZE CAP": "text-[hsl(var(--bb-amber))]",
  "BLOCKED - HALTED": "text-[hsl(var(--bb-crimson))]",
  "KILL SWITCH TRIGGERED": "text-[#0b0e14] bg-[hsl(var(--bb-crimson))] px-1",
  INFO: "text-muted-foreground",
};

export function AuditLog({ entries }: { entries: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = entries[entries.length - 1]?.id;
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [last]);

  return (
    <section className="panel flex flex-col min-h-0 h-full">
      <header className="flex items-center justify-between px-3 py-2 border-b border-border">
        <h2 className="font-mono text-xs font-semibold tracking-[0.18em] text-foreground" data-testid="text-log-header">
          BLACKBOX.XAU // AUDIT LOG
        </h2>
        <span className="font-mono text-[10px] text-muted-foreground">{entries.length} events</span>
      </header>
      <div ref={ref} className="flex-1 overflow-y-auto px-3 py-2 font-mono text-[11.5px] leading-[1.55] min-h-[200px]" data-testid="list-audit-log">
        {entries.map((e) => (
          <div key={e.id} className="log-in py-[1px]" data-testid={`row-log-${e.id}`}>
            <span className="text-muted-foreground/70">{e.time}</span>{" "}
            <span className={`font-semibold ${TAG_CLASS[e.tag]}`}>[{e.tag}]</span>{" "}
            <span className="text-foreground/85 break-words">{e.message}</span>
          </div>
        ))}
        <div className="text-[hsl(var(--bb-emerald))]">
          &gt; <span className="blink">_</span>
        </div>
      </div>
    </section>
  );
}
