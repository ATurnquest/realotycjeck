import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, RotateCcw } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import BattleBoard from "@/components/battle/BattleBoard";
import LiteracyReport from "@/components/results/LiteracyReport";
import RoundRow from "@/components/game/RoundRow";
import { useGame } from "@/lib/gameStore";

export const Route = createFileRoute("/battle")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Human vs. AI · RealityCheck" },
      { name: "description", content: "You against Gemini, round by round." },
    ],
  }),
  component: BattlePage,
});

function BattlePage() {
  const game = useGame();
  const battle = game.lastBattle;

  if (!battle) {
    return (
      <PageShell>
        <div className="panel mx-auto max-w-md p-6 text-center">
          <Bot className="mx-auto h-6 w-6 text-primary" />
          <p className="mt-3 font-heading text-lg font-semibold text-foreground">No battle yet</p>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">Take on Gemini over six cards and see who reads the signals better.</p>
          <Link
            to="/play/human"
            className="game-btn mt-5 h-12 w-full rounded-[16px] bg-primary text-[14px] text-primary-foreground"
          >
            Start a battle
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div className="animate-fade-up">
          <BattleBoard you={battle.you} gemini={battle.gemini} verified={battle.verified} />
        </div>

        <LiteracyReport rounds={battle.rounds} />
        {battle.verified && battle.you > battle.gemini && (
          <div className="panel p-4 text-sm leading-relaxed text-foreground">
            You got {battle.rounds.filter((r) => r.correct && !r.geminiCorrect).length} {battle.rounds.filter((r) => r.correct && !r.geminiCorrect).length === 1 ? "question" : "questions"} right that Gemini missed.
          </div>
        )}

        <div className="panel p-4 animate-fade-up animate-delay-1">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Round by round</p>
            <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">you / gemini</span>
          </div>
          <ul className="mt-3 space-y-2">
            {battle.rounds.map((round, index) => (
              <RoundRow key={`${round.id}-${index}`} round={round} index={index} battle />
            ))}
          </ul>
        </div>

        {game.last?.mode === "human" && game.last.feedback && (
          <div className="panel p-4 animate-fade-up animate-delay-2">
            <p className="eyebrow">Your next move</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{game.last.feedback.summary}</p>
          </div>
        )}

        <div className="flex gap-2 animate-fade-up animate-delay-2">
          <Link
            to="/play/human"
            className="game-btn h-14 flex-1 rounded-[18px] bg-primary text-[14px] text-primary-foreground glow"
          >
            <RotateCcw className="h-4 w-4" /> Rematch
          </Link>
          <Link
            to="/"
            className="game-btn h-14 flex-1 rounded-[18px] border border-border bg-muted text-[14px] text-foreground hover:bg-muted"
          >
            Back home
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
