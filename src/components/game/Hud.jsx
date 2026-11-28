import { Clock, Flame, Sparkles } from "lucide-react";
import { formatClock } from "@/lib/gameEngine";

export default function Hud({ index, total, timeLeft, score, streak, battle }) {
  const progress = Math.round(((index + 1) / total) * 100);
  const danger = timeLeft <= 5;

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="chip font-mono">
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>

        {battle ? (
          <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold">
            <span className="text-primary">YOU {battle.you}</span>
            <span className="text-white/25">vs</span>
            <span className="text-white/60">GEMINI {battle.gemini}</span>
          </div>
        ) : (
          <span className="chip">
            <Sparkles className="h-3 w-3 text-primary" /> {score}
          </span>
        )}

        <div className="flex items-center gap-2">
          <span className={`chip ${danger ? "border-rose-400/40 bg-rose-500/15 text-rose-200" : ""}`}>
            <Clock className="h-3 w-3" /> {formatClock(timeLeft)}
          </span>
          <span className={`chip ${streak >= 3 ? "border-amber-300/40 bg-amber-400/10 text-amber-200" : ""}`}>
            <Flame className={`h-3 w-3 ${streak >= 3 ? "text-amber-300" : "text-white/40"}`} /> {streak}
          </span>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#a97bff] to-[#5b4bff] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}