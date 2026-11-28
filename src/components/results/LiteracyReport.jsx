import { Camera, ScanEye, Target, Lightbulb } from "lucide-react";

function origin(round) {
  if (round.verdict === "human" || round.verdict === "ai") return round.verdict;
  if (round.label !== "IMAGE CHALLENGE") return null;
  if (round.correctAnswerText === "Authentic") return "human";
  if (round.correctAnswerText === "AI-generated") return "ai";
  return null;
}

function Skill({ label, Icon, rounds }) {
  const correct = rounds.filter((r) => r.correct).length;
  const total = rounds.length;
  const pct = total ? Math.round(correct / total * 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm">
        <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="flex-1 font-medium text-foreground">{label}</span>
        <span className="font-semibold tabular-nums text-foreground">{total ? correct + "/" + total : "Not tested"}</span>
      </div>
      {total > 0 && <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: pct + "%" }} /></div>}
    </div>
  );
}

export default function LiteracyReport({ rounds = [] }) {
  if (!rounds.length) return null;
  const human = rounds.filter((r) => origin(r) === "human");
  const ai = rounds.filter((r) => origin(r) === "ai");
  const other = rounds.filter((r) => !origin(r));
  const correct = rounds.filter((r) => r.correct).length;
  const pct = Math.round(correct / rounds.length * 100);
  const missed = rounds.filter((r) => !r.correct);
  const lesson = missed.find((r) => r.visualLesson?.transferTip)?.visualLesson;
  const humanRate = human.length ? human.filter((r) => r.correct).length / human.length : null;
  const aiRate = ai.length ? ai.filter((r) => r.correct).length / ai.length : null;
  const tip = lesson?.transferTip || (missed.length === 0
    ? "Keep checking original sources, even when an image looks convincing."
    : humanRate !== null && (aiRate === null || humanRate < aiRate)
      ? "Unusual details can occur in genuine photographs. Check the original source before calling an image AI-generated."
      : aiRate !== null && aiRate < 1
        ? "Zoom in on fine details, compare them with reliable references, and verify the creation history."
        : "Check the evidence behind each claim and compare independent sources.");
  return (
    <section className="panel space-y-5 p-5" aria-labelledby="literacy-report-heading">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Target className="h-6 w-6" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h2 id="literacy-report-heading" className="font-heading text-lg font-semibold text-foreground">Your AI literacy report</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{correct} of {rounds.length} answers correct in this quiz</p>
        </div>
        <span className="text-2xl font-bold tabular-nums text-primary">{pct}%</span>
      </div>
      <div className="space-y-4">
        <Skill label="Recognizing real photos" Icon={Camera} rounds={human} />
        <Skill label="Spotting AI images" Icon={ScanEye} rounds={ai} />
        {other.length > 0 && <Skill label="Other quiz questions" Icon={Target} rounds={other} />}
      </div>
      <div className="flex gap-3 rounded-2xl border border-primary/20 bg-primary/[0.06] p-4">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-semibold text-foreground">Your next learning goal</h3>
          <p className="mt-1 text-sm leading-relaxed text-foreground">{tip}</p>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">Based on this quiz only, not a formal measure of AI literacy.</p>
    </section>
  );
}
