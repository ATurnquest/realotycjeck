import { createFileRoute, Link } from "@tanstack/react-router";
import { RotateCcw, Search, Sparkles } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import ResultHero from "@/components/results/ResultHero";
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
          <p className="font-heading text-lg font-semibold text-white">No round finished yet</p>
          <p className="mt-1.5 text-[12.5px] text-white/55">Play a round and your breakdown lands here.</p>
          <Link
            to="/play/spot"
            className="game-btn mt-5 h-12 w-full rounded-[16px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[14px] text-white"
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

        <div className="panel p-4 animate-fade-up animate-delay-1">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Round recap</p>
            <span className="text-[9px] uppercase tracking-[0.14em] text-white/30">your call</span>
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
            <span className="text-[9px] uppercase tracking-[0.14em] text-white/30">{game.games} rounds played</span>
          </div>
          <div className="mt-3">
            <BadgeGrid game={game} />
          </div>
        </div>

        {result.feedback && (
          <div className="panel p-4 animate-fade-up animate-delay-2">
            <p className="eyebrow">Personalized feedback</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/70">{result.feedback.summary}</p>
            {result.feedback.recommendations?.map((item) => (
              <p key={`${item.topic}-${item.action}`} className="mt-2 text-[11.5px] text-white/50">
                <span className="font-medium text-white/70">{item.topic}:</span> {item.action}
              </p>
            ))}
          </div>
        )}

        <div className="flex gap-2 animate-fade-up animate-delay-2">
          <Link
            to={`/play/${result.mode}`}
            className="game-btn h-14 flex-1 rounded-[18px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[14px] text-white glow"
          >
            <RotateCcw className="h-4 w-4" /> Play again
          </Link>
          <Link
            to="/play/daily"
            className="game-btn h-14 flex-1 rounded-[18px] border border-white/15 bg-white/[0.05] text-[14px] text-white/80 hover:bg-white/[0.09]"
          >
            <Sparkles className="h-4 w-4 text-primary" /> Daily challenge
          </Link>
        </div>
        <Link
          to="/evidence"
          className="game-btn h-12 w-full rounded-[16px] border border-white/10 bg-white/[0.04] text-[12px] text-white/70 hover:bg-white/[0.08]"
        >
          <Search className="h-4 w-4 text-primary" /> Investigate a claim with evidence
        </Link>
      </div>
    </PageShell>
  );
}
