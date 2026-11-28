import { Check, X } from "lucide-react";

function Mark({ ok, label }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      <span className={`grid h-6 w-6 place-items-center rounded-full ${ok ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>
        {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
      </span>
      <span className="text-[8px] uppercase tracking-[0.12em] text-white/30">{label}</span>
    </span>
  );
}

export default function RoundRow({ round, index, battle }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <span className="font-mono text-[11px] text-white/30">{String(index + 1).padStart(2, "0")}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-white/85">{round.label}</p>
        <p className="truncate text-[10px] text-white/40">{round.tell}</p>
      </div>
      <div className="flex items-center gap-2">
        <Mark ok={round.correct} label="you" />
        {battle ? <Mark ok={round.geminiCorrect} label="ai" /> : null}
      </div>
    </li>
  );
}