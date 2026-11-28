import { Check, X } from "lucide-react";

function Mark({ ok, label }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      <span className={`grid h-6 w-6 place-items-center rounded-full ${ok ? "bg-emerald-400/15 text-emerald-700" : "bg-rose-400/15 text-rose-700"}`}>
        {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
      </span>
      <span className="text-[8px] uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
    </span>
  );
}

export default function RoundRow({ round, index, battle }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-muted px-3 py-2.5">
      <span className="font-mono text-[11px] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{round.label}</p>
        <p className="text-xs text-muted-foreground">{round.tell}</p>
      </div>
      <div className="flex items-center gap-2">
        <Mark ok={round.correct} label="you" />
        {battle && (round.geminiUnavailable ? <span className="text-xs text-muted-foreground">AI unavailable</span> : <Mark ok={round.geminiCorrect} label="ai" />)}
      </div>
    </li>
  );
}