import { Flame, Sparkles } from "lucide-react";

export default function Hud({ index, total, score, streak, battle }) {
  const progress = Math.round(((index + 1) / total) * 100);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="chip font-mono">
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>

        {battle ? (
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-[11px] font-semibold">
            <span className="text-primary">YOU {battle.you}</span>
            <span className="text-muted-foreground">vs</span>
            <span className="text-muted-foreground">GEMINI {battle.gemini}</span>
          </div>
        ) : (
          <span className="chip">
            <Sparkles className="h-3 w-3 text-primary" /> {score}
          </span>
        )}

        <div className="flex items-center gap-2">
          <span className="chip border-amber-300/40 bg-amber-100 text-amber-800">
            <Flame className="h-3 w-3 text-amber-700" /> {streak}
          </span>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#a97bff] to-[#5b4bff] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}