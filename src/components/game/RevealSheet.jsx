import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Clock, HelpCircle, Search, Sparkles, X, Lightbulb, ScanEye, ShieldCheck } from "lucide-react";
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
        role="dialog" aria-modal="true" aria-label="Answer feedback" className="flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border-t border-border bg-card shadow-2xl"
      >
        <div className="shrink-0 px-5 pt-3 pb-3 border-b border-border">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted" />

        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border ${tone.border} ${tone.bg} ${tone.text} animate-pop`}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className={`font-heading text-xl font-semibold ${tone.text}`}>{title}</p>
            <p className="text-sm text-muted-foreground">
              {(round.correctAnswerText || VERDICT_LABEL[round.verdict])} · {round.label.toLowerCase()}
            </p>
          </div>
          <span className="chip border-primary/30 bg-primary/15 text-foreground">
            <Sparkles className="h-3 w-3 text-primary" /> +{round.points}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-xs ${tone.border} ${tone.bg} ${tone.text}`}>
            {timeout ? "No answer" : `You: ${round.choiceText || (round.choice === "unsure" ? "Unsure" : VERDICT_LABEL[round.choice])}`}
          </span>
          {!round.correct && (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-700">
              Answer: {round.correctAnswerText || VERDICT_LABEL[round.verdict]}
            </span>
          )}
          {battle && (
            <span className="chip">
              Gemini: {round.geminiPickText || "Unavailable"} {!round.geminiUnavailable && (round.geminiCorrect ? "✓" : "✗")}
            </span>
          )}
        </div>

        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
        {battle && round.geminiExplanation && (
          <div className="mt-3 rounded-2xl border border-border bg-muted p-3 text-sm leading-relaxed text-foreground">
            <span className="font-medium text-muted-foreground">Gemini reasoning</span>
            {typeof round.geminiConfidence === "number" ? ` · ${Math.round(round.geminiConfidence * 100)}% confidence` : ""}
            <p className="mt-1">{round.geminiExplanation}</p>
          </div>
        )}

        {battle && round.geminiUnavailable && (
          <p className="mt-3 text-sm text-amber-800">
            Gemini did not return an answer for this round. Your submitted answer was still graded by the backend.
          </p>
        )}

        {imageUrl && (
          <section className="mt-5 space-y-4">
            <div className="flex items-center gap-2">
              <ScanEye className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold text-foreground">The tell: what to look for</h2>
            </div>
            <img src={imageUrl} alt="The quiz image for visual inspection" className="max-h-[28vh] w-full rounded-2xl bg-muted object-contain" />
            {round.visualLesson ? (
              <>
                <p className="text-sm leading-relaxed text-muted-foreground">Gemini's visual observations — clues to investigate, not proof.</p>
                {round.visualLesson.clues?.length ? round.visualLesson.clues.map((clue, index) => (
                  <div key={index} className="flex gap-3 rounded-2xl border border-border bg-muted/40 p-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">{index + 1}</span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="text-base font-semibold leading-snug text-foreground">{clue.location}</h3>
                      <p className="text-sm leading-relaxed text-foreground">{clue.observation}</p>
                      <div className="border-t border-border pt-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">What to check</p>
                        <p className="mt-1 text-sm leading-relaxed text-foreground">{clue.check}</p>
                      </div>
                    </div>
                  </div>
                )) : <p className="rounded-xl bg-muted p-3 text-sm leading-relaxed text-foreground">No distinctive visual clue was identified. Some synthetic images look entirely convincing.</p>}
                <div className="flex gap-3 rounded-2xl border border-primary/20 bg-primary/[0.07] p-4">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Try this on other images</h3>
                    <p className="mt-1 text-sm leading-relaxed text-foreground">{round.visualLesson.transferTip}</p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{round.visualLesson.limitation} Appearance alone cannot establish authorship.</p>
              </>
            ) : (
              <p className="rounded-xl bg-muted p-4 text-sm leading-relaxed text-foreground">No image-specific lesson is available yet. Inspect details, lighting and context, and compare the image with reliable references. Appearance alone cannot establish authorship.</p>
            )}
          </section>
        )}
        <section className="mt-5 rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">{imageUrl ? "How we know" : "Explanation"}</h2>
          </div>
          {!imageUrl && <p className="mt-2 text-sm font-medium text-foreground">{round.tell}</p>}
          <p className="mt-2 text-sm leading-relaxed text-foreground">{round.explanation}</p>
          <div className="mt-3 border-t border-border pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Search className="h-4 w-4" /> Sources</div>
            <div className="mt-2 space-y-2 text-sm leading-relaxed">
              {round.sources?.length ? round.sources.map((source) => (
                <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="block break-words font-medium text-primary underline underline-offset-2">{source.title || source.url}</a>
              )) : <p className="text-muted-foreground">{round.source}</p>}
            </div>
          </div>
        </section>
        </div>

        <div className="shrink-0 border-t border-border bg-card px-5 pt-3 pb-5">
        <button
          type="button"
          onClick={onNext}
          disabled={busy}
          className="game-btn h-14 w-full rounded-[18px] bg-primary text-[15px] text-primary-foreground glow"
        >
          {busy ? "Loading results…" : isLast ? "See results" : "Next challenge"}
          <ArrowRight className="h-4 w-4" />
        </button>

        {timeout && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <Clock className="h-3 w-3" /> The clock is the boss
          </p>
        )}
        </div>
      </motion.div>
    </div>
  );
}
