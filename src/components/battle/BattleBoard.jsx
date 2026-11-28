import { Bot } from "lucide-react";

export default function BattleBoard({ you, gemini }) {
  const lead = you > gemini;
  const behind = you < gemini;
  const message = lead ? "Human takes the lead!" : behind ? "Gemini pulls ahead!" : "It's tied!";
  const tone = lead
    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
    : behind
      ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
      : "border-amber-400/40 bg-amber-500/15 text-amber-200";

  return (
    <section className="panel-strong relative overflow-hidden p-6 text-center">
      <div className="grid-fade pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl animate-glow" aria-hidden="true" />

      <p className="eyebrow relative">Human vs. AI</p>

      <div className="relative mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div>
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#a97bff] to-[#5b4bff] font-heading text-[11px] font-bold text-white">
            YOU
          </span>
          <p className="mt-2 font-heading text-4xl font-bold text-white animate-pop">{you}</p>
          <p className="text-[9px] uppercase tracking-[0.18em] text-white/40">human</p>
        </div>

        <span className="font-heading text-[11px] uppercase tracking-[0.2em] text-white/25">vs</span>

        <div>
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-white/15 bg-white/[0.07] text-white/70">
            <Bot className="h-5 w-5" />
          </span>
          <p className="mt-2 font-heading text-4xl font-bold text-white/80 animate-pop">{gemini}</p>
          <p className="text-[9px] uppercase tracking-[0.18em] text-white/40">gemini</p>
        </div>
      </div>

      <p className={`relative mt-5 inline-flex rounded-full border px-4 py-1.5 text-[13px] font-semibold ${tone}`}>
        {message}
      </p>
    </section>
  );
}