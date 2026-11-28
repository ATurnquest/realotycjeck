import { motion } from "framer-motion";
import { ArrowRight, Check, Clock, HelpCircle, Search, Sparkles, X } from "lucide-react";
import { VERDICT_LABEL } from "@/lib/gameEngine";

const TONES = {
  correct: { border: "border-emerald-400/40", bg: "bg-emerald-500/15", text: "text-emerald-200", Icon: Check },
  unsure: { border: "border-amber-400/40", bg: "bg-amber-500/15", text: "text-amber-200", Icon: HelpCircle },
  wrong: { border: "border-rose-400/40", bg: "bg-rose-500/15", text: "text-rose-200", Icon: X },
};

export default function RevealSheet({ round, isLast, onNext, battle }) {
  const timeout = round.choice === "timeout";
  const tone = TONES[round.correct ? "correct" : timeout ? "wrong" : round.choice === "unsure" ? "unsure" : "wrong"];
  const { Icon } = tone;
  const title = round.correct ? "Correct" : timeout ? "Time's up" : round.choice === "unsure" ? "Noted" : "Missed";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[32px] border-t border-white/12 bg-[#0A0C1B] p-5 pb-7 shadow-[0_-30px_80px_rgba(0,0,0,0.7)]"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />

        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border ${tone.border} ${tone.bg} ${tone.text} animate-pop`}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className={`font-heading text-lg font-semibold ${tone.text}`}>{title}</p>
            <p className="text-[11px] text-white/45">
              {(round.correctAnswerText || VERDICT_LABEL[round.verdict])} · {round.label.toLowerCase()}
            </p>
          </div>
          <span className="chip border-primary/30 bg-primary/15 text-white">
            <Sparkles className="h-3 w-3 text-primary" /> +{round.points}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-[11px] ${tone.border} ${tone.bg} ${tone.text}`}>
            {timeout ? "No answer" : `You: ${round.choiceText || (round.choice === "unsure" ? "Unsure" : VERDICT_LABEL[round.choice])}`}
          </span>
          {!round.correct && (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-200">
              Answer: {round.correctAnswerText || VERDICT_LABEL[round.verdict]}
            </span>
          )}
          {battle && (
            <span
              className={`rounded-full border px-2.5 py-1 text-[11px] ${
                round.geminiCorrect
                  ? "border-white/12 bg-white/[0.06] text-white/60"
                  : "border-white/12 bg-white/[0.03] text-white/35"
              }`}
            >
              Gemini: {round.geminiPickText || VERDICT_LABEL[round.geminiPick] || "Unavailable"} {!round.geminiUnavailable && (round.geminiCorrect ? "✓" : "✗")}
            </span>
          )}
        </div>

        {battle && round.geminiExplanation && (
          <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.025] p-3 text-[11.5px] leading-relaxed text-white/55">
            <span className="font-medium text-white/75">Gemini reasoning</span>
            {typeof round.geminiConfidence === "number" ? ` · ${Math.round(round.geminiConfidence * 100)}% confidence` : ""}
            <p className="mt-1">{round.geminiExplanation}</p>
          </div>
        )}

        {battle && round.geminiUnavailable && (
          <p className="mt-3 text-[11.5px] text-amber-200/75">
            Gemini did not return an answer for this round. Your submitted answer was still graded by the backend.
          </p>
        )}

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.035] p-3.5">
          <p className="eyebrow">The tell</p>
          <p className="mt-1 text-[13px] font-medium text-white">{round.tell}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-white/60">{round.explanation}</p>
        </div>

        <div className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/[0.08] p-3.5">
          <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <div className="text-[12px] leading-relaxed text-white/70">
            {round.sources?.length ? round.sources.map((source) => (
              <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="block break-words hover:text-white hover:underline">
                {source.title || source.url}
              </a>
            )) : <p>{round.source}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="game-btn mt-5 h-14 w-full rounded-[18px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[15px] text-white glow"
        >
          {isLast ? "See results" : "Next challenge"}
          <ArrowRight className="h-4 w-4" />
        </button>

        {timeout && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/30">
            <Clock className="h-3 w-3" /> The clock is the boss
          </p>
        )}
      </motion.div>
    </div>
  );
}
