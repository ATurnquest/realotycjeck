import { Bot } from "lucide-react";

export default function BattleBoard({ you, gemini, verified }) {
  const lead = you > gemini;
  const behind = you < gemini;
  const message = !verified ? "Verified battle result unavailable" : lead ? "You outscored Gemini!" : behind ? "Gemini won this round" : "It's tied!";
  const tone = !verified
    ? "border-border bg-muted text-muted-foreground"
    : lead
    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-700"
    : behind
      ? "border-rose-400/40 bg-rose-500/15 text-rose-700"
      : "border-amber-400/40 bg-amber-500/15 text-amber-700";

  return (
    <section className="panel-strong relative overflow-hidden p-6 text-center">
      <div className="grid-fade pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl animate-glow" aria-hidden="true" />

      <p className="eyebrow relative">Human vs. AI</p>

      <div className="relative mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div>
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-primary font-heading text-[11px] font-bold text-primary-foreground">
            YOU
          </span>
          <p className="mt-2 font-heading text-4xl font-bold text-foreground animate-pop">{you}</p>
          <p className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground">human</p>
        </div>

        <span className="font-heading text-[11px] uppercase tracking-[0.2em] text-muted-foreground">vs</span>

        <div>
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-border bg-muted text-muted-foreground">
            <Bot className="h-5 w-5" />
          </span>
          <p className="mt-2 font-heading text-4xl font-bold text-foreground animate-pop">{verified ? gemini : "—"}</p>
          <p className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground">gemini</p>
        </div>
      </div>

      <p className={`relative mt-5 inline-flex rounded-full border px-4 py-1.5 text-[13px] font-semibold ${tone}`}>
        {message}
      </p>
    </section>
  );
}