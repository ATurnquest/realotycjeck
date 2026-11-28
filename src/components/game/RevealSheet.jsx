import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Clock, HelpCircle, Search, Sparkles, X } from "lucide-react";
import { VERDICT_LABEL } from "@/lib/gameEngine";

const TONES = {
  correct: { border: "border-emerald-400/40", bg: "bg-emerald-500/15", text: "text-emerald-700", Icon: Check },
  unsure: { border: "border-amber-400/40", bg: "bg-amber-500/15", text: "text-amber-700", Icon: HelpCircle },
  wrong: { border: "border-rose-400/40", bg: "bg-rose-500/15", text: "text-rose-700", Icon: X },
};

export default function RevealSheet({ round, imageUrl, isLast, onNext, battle, busy }) {
  const reduceMotion = useReducedMotion();
  const timeout = round.choice === "timeout";
  const tone = TONES[round.correct ? "correct" : timeout ? "wrong" : round.choice === "unsure" ? "unsure" : "wrong"];
  const { Icon } = tone;
  const title = round.correct ? "Correct" : timeout ? "Time's up" : round.choice === "unsure" ? "Noted" : "Missed";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#211637]/50 backdrop-blur-sm">
      <motion.div
        initial={reduceMotion ? false : { y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[32px] border-t border-border bg-card p-5 pb-7 shadow-2xl"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted" />

        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border ${tone.border} ${tone.bg} ${tone.text} animate-pop`}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className={`font-heading text-lg font-semibold ${tone.text}`}>{title}</p>
            <p className="text-[11px] text-muted-foreground">
              {(round.correctAnswerText || VERDICT_LABEL[round.verdict])} · {round.label.toLowerCase()}
            </p>
          </div>
          <span className="chip border-primary/30 bg-primary/15 text-foreground">
            <Sparkles className="h-3 w-3 text-primary" /> +{round.points}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-[11px] ${tone.border} ${tone.bg} ${tone.text}`}>
            {timeout ? "No answer" : `You: ${round.choiceText || (round.choice === "unsure" ? "Unsure" : VERDICT_LABEL[round.choice])}`}
          </span>
          {!round.correct && (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-700">
              Answer: {round.correctAnswerText || VERDICT_LABEL[round.verdict]}
            </span>
          )}
          {battle && (
            <span className="chip">
              Gemini: {round.geminiPickText || "Unavailable"} {!round.geminiUnavailable && (round.geminiCorrect ? "✓" : "✗")}
            </span>
          )}
        </div>

        {battle && round.geminiExplanation && (
          <div className="mt-3 rounded-2xl border border-border bg-muted p-3 text-[11.5px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-muted-foreground">Gemini reasoning</span>
            {typeof round.geminiConfidence === "number" ? ` · ${Math.round(round.geminiConfidence * 100)}% confidence` : ""}
            <p className="mt-1">{round.geminiExplanation}</p>
          </div>
        )}

        {battle && round.geminiUnavailable && (
          <p className="mt-3 text-[11.5px] text-amber-800">
            Gemini did not return an answer for this round. Your submitted answer was still graded by the backend.
          </p>
        )}

        {imageUrl && (
          <section className="mt-4 space-y-3 rounded-2xl border border-border bg-muted p-3.5">
            <div>
              <p className="eyebrow">The tell</p>
              <p className="mt-1 text-[12px] text-muted-foreground">Inspect the exact image you just answered.</p>
            </div>
            <a href={imageUrl} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-background" aria-label="View full quiz image">
              <img src={imageUrl} alt="The quiz image for visual inspection" className="mx-auto max-h-[36vh] w-full object-contain" />
            </a>
            {round.visualLesson ? (
              <>
                <p className="text-[11px] font-medium text-muted-foreground">Gemini visual guidance · possible clues, not proof</p>
                {round.visualLesson.clues.length ? round.visualLesson.clues.map((clue, index) => (
                  <div key={index} className="rounded-xl border border-border bg-card p-3">
                    <p className="text-[13px] font-semibold text-foreground">{index + 1}. {clue.location}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{clue.observation}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-foreground"><strong>What to check:</strong> {clue.check}</p>
                  </div>
                )) : <p className="text-[12px] text-muted-foreground">No distinctive visual clue was identified.</p>}
                <div className="rounded-xl border border-primary/20 bg-primary/[0.08] p-3">
                  <p className="text-[12px] font-semibold text-foreground">Apply this to other images</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{round.visualLesson.transferTip}</p>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{round.visualLesson.limitation} Appearance alone cannot establish authorship.</p>
              </>
            ) : (
              <p className="text-[12px] leading-relaxed text-muted-foreground">An image-specific analysis is not available yet. Inspect details, lighting and context, and compare the original with reliable references. Appearance alone cannot establish authorship.</p>
            )}
          </section>
        )}
        <div className="mt-4 rounded-2xl border border-border bg-muted p-3.5">
          <p className="eyebrow">{imageUrl ? "How we know" : "Explanation"}</p>
          {!imageUrl && <p className="mt-1 text-[13px] font-medium text-foreground">{round.tell}</p>}
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{round.explanation}</p>
        </div>

        <div className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/[0.08] p-3.5">
          <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <div className="text-[12px] leading-relaxed text-muted-foreground">
            {round.sources?.length ? round.sources.map((source) => (
              <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="block break-words hover:text-foreground hover:underline">
                {source.title || source.url}
              </a>
            )) : <p>{round.source}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          disabled={busy}
          className="game-btn mt-5 h-14 w-full rounded-[18px] bg-primary text-[15px] text-primary-foreground glow"
        >
          {busy ? "Loading results…" : isLast ? "See results" : "Next challenge"}
          <ArrowRight className="h-4 w-4" />
        </button>

        {timeout && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <Clock className="h-3 w-3" /> The clock is the boss
          </p>
        )}
      </motion.div>
    </div>
  );
}
