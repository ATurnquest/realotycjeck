import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, RotateCcw } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import BattleBoard from "@/components/battle/BattleBoard";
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
          <p className="mt-3 font-heading text-lg font-semibold text-white">No battle yet</p>
          <p className="mt-1.5 text-[12.5px] text-white/55">Take on Gemini over six cards and see who reads the signals better.</p>
          <Link
            to="/play/human"
            className="game-btn mt-5 h-12 w-full rounded-[16px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[14px] text-white"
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
          <BattleBoard you={battle.you} gemini={battle.gemini} />
        </div>

        <div className="panel p-4 animate-fade-up animate-delay-1">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Round by round</p>
            <span className="text-[9px] uppercase tracking-[0.14em] text-white/30">you / gemini</span>
          </div>
          <ul className="mt-3 space-y-2">
            {battle.rounds.map((round, index) => (
              <RoundRow key={`${round.id}-${index}`} round={round} index={index} battle />
            ))}
          </ul>
        </div>

        {game.last?.feedback && (
          <div className="panel p-4 animate-fade-up animate-delay-2">
            <p className="eyebrow">Your next move</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/65">{game.last.feedback.summary}</p>
          </div>
        )}

        <div className="flex gap-2 animate-fade-up animate-delay-2">
          <Link
            to="/play/human"
            className="game-btn h-14 flex-1 rounded-[18px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[14px] text-white glow"
          >
            <RotateCcw className="h-4 w-4" /> Rematch
          </Link>
          <Link
            to="/"
            className="game-btn h-14 flex-1 rounded-[18px] border border-white/15 bg-white/[0.05] text-[14px] text-white/80 hover:bg-white/[0.09]"
          >
            Back home
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
