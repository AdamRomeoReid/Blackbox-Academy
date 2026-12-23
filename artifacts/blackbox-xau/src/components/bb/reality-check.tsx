import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const POINTS = [
  {
    k: "01",
    title: "Screenshots are not track records",
    body: "Many viral 'AI bot' results come from demo accounts, short cherry-picked windows, or backtests. A demo fill has no slippage, no spread spikes and no real money at risk, so it proves very little.",
  },
  {
    k: "02",
    title: "Smooth equity can hide grid risk",
    body: "Grid and martingale scripts add positions as price moves against them. The curve looks steady until one strong trend or news spike wipes out months of small gains. Some bots are also sold as paid scripts where the seller earns whether or not you do.",
  },
  {
    k: "03",
    title: "Guardrails are what make any bot safer",
    body: "A real kill switch, rate limits against runaway order loops, position-size caps and zero hardcoded API keys or broker passwords protect your account from bugs and leaks, whoever wrote the strategy.",
  },
];

export function RealityCheck() {
  return (
    <Dialog>
      <DialogTrigger
        className="font-mono text-[11px] tracking-[0.14em] uppercase border border-[hsl(var(--bb-gold)/0.5)] text-[hsl(var(--bb-gold))] px-3 py-1.5 hover:bg-[hsl(var(--bb-gold)/0.1)] transition-colors"
        data-testid="button-reality-check"
      >
        Reality Check
      </DialogTrigger>
      <DialogContent className="bg-[#0d1119] border-border rounded-none max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-mono tracking-[0.12em] text-sm text-[hsl(var(--bb-gold))]">BLACKBOX.XAU // REALITY CHECK</DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm">
            What the flashy social-media bot clips usually leave out.
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-4 mt-2">
          {POINTS.map((p) => (
            <li key={p.k} className="grid grid-cols-[2.25rem_1fr] gap-2" data-testid={`text-reality-${p.k}`}>
              <span className="font-mono text-[hsl(var(--bb-emerald))] text-sm">{p.k}</span>
              <div>
                <p className="font-semibold text-foreground">{p.title}</p>
                <p className="text-sm text-muted-foreground leading-relaxed mt-1">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="font-mono text-[10px] text-muted-foreground border-t border-border pt-3 mt-1">
          Educational simulation. Not financial advice. Not every bot is a scam; check the risk controls before trusting any.
        </p>
      </DialogContent>
    </Dialog>
  );
}
