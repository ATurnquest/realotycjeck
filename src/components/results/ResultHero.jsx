import { Check, Flame, Target, Zap } from "lucide-react";

export default function ResultHero({ result }) {
  return (
    <section className="panel-strong relative overflow-hidden p-6 text-center">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl animate-glow" aria-hidden="true" />

      <p className="eyebrow relative">{result.title} · round complete</p>

      <p className="relative mt-3 font-heading text-6xl font-bold text-gradient">{result.score}</p>
      <p className="relative text-[10px] uppercase tracking-[0.24em] text-white/40">points</p>

      <div className="relative mt-5 flex flex-wrap justify-center gap-2">
        <span className="chip"><Target className="h-3 w-3 text-primary" /> {result.accuracy}% accuracy</span>
        <span className="chip"><Check className="h-3 w-3 text-emerald-300" /> {result.correct}/{result.total} correct</span>
        <span className="chip"><Flame className="h-3 w-3 text-amber-300" /> streak {result.bestStreak}</span>
        <span className="chip border-primary/30 bg-primary/15 text-white"><Zap className="h-3 w-3 text-primary" /> +{result.xp} XP</span>
        {typeof result.confidenceCalibration === "number" && (
          <span className="chip">Confidence calibration {Math.round(result.confidenceCalibration)}%</span>
        )}
      </div>
    </section>
  );
}
