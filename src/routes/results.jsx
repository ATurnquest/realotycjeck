import { createFileRoute, Link } from "@tanstack/react-router";
import { RotateCcw, Search, Sparkles } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import ResultHero from "@/components/results/ResultHero";
import LiteracyReport from "@/components/results/LiteracyReport";
import BadgeGrid from "@/components/results/BadgeGrid";
import RoundRow from "@/components/game/RoundRow";
import { useGame } from "@/lib/gameStore";

export const Route = createFileRoute("/results")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Round results · RealityCheck" },
      { name: "description", content: "Your score, the tells you missed and the badges you unlocked." },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const game = useGame();
  const result = game.last;

  if (!result) {
    return (
      <PageShell>
        <div className="panel mx-auto max-w-md p-6 text-center">
          <p className="font-heading text-lg font-semibold text-foreground">No round finished yet</p>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">Play a round and your breakdown lands here.</p>
          <Link
            to="/play/spot"
            className="game-btn mt-5 h-12 w-full rounded-[16px] bg-primary text-[14px] text-primary-foreground"
          >
            Play Spot It
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div className="animate-fade-up">
          <ResultHero result={result} />
        </div>

        <LiteracyReport rounds={result.rounds} />

        <div className="panel p-4 animate-fade-up animate-delay-1">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Round recap</p>
            <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">your call</span>
          </div>
          <ul className="mt-3 space-y-2">
            {result.rounds.map((round, index) => (
              <RoundRow key={`${round.id}-${index}`} round={round} index={index} />
            ))}
          </ul>
        </div>

        <div className="panel p-4 animate-fade-up animate-delay-2">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Badges</p>
            <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{game.games} rounds played</span>
          </div>
          <div className="mt-3">
            <BadgeGrid game={game} />
          </div>
        </div>

        {result.feedback && (
          <div className="panel p-4 animate-fade-up animate-delay-2">
            <p className="eyebrow">Personalized feedback</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{result.feedback.summary}</p>
            {result.feedback.recommendations?.map((item) => (
              <p key={`${item.topic}-${item.action}`} className="mt-2 text-[11.5px] text-muted-foreground">
                <span className="font-medium text-muted-foreground">{item.topic}:</span> {item.action}
              </p>
            ))}
          </div>
        )}

        <div className="flex gap-2 animate-fade-up animate-delay-2">
          <Link
            to={result.mode === "classroom" && result.live ? "/join" : `/play/${result.mode}`}
            search={result.mode === "classroom" && result.live ? { code: game.classroom?.code } : undefined}
            className="game-btn h-14 flex-1 rounded-[18px] bg-primary text-[14px] text-primary-foreground glow"
          >
            <RotateCcw className="h-4 w-4" /> Play again
          </Link>
          <Link
            to="/play/daily"
            className="game-btn h-14 flex-1 rounded-[18px] border border-border bg-muted text-[14px] text-foreground hover:bg-muted"
          >
            <Sparkles className="h-4 w-4 text-primary" /> Daily challenge
          </Link>
        </div>
        <Link
          to="/evidence"
          className="game-btn h-12 w-full rounded-[16px] border border-border bg-muted text-[12px] text-muted-foreground hover:bg-muted"
        >
          <Search className="h-4 w-4 text-primary" /> Investigate a claim with evidence
        </Link>
      </div>
    </PageShell>
  );
}
