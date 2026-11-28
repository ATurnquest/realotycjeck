import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, CalendarDays, Check, Eye, Play, ScanLine, Sparkles, Users } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import ModeCard from "@/components/home/ModeCard";
import PlayerStrip from "@/components/home/PlayerStrip";
import { useGame, todayKey } from "@/lib/gameStore";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RealityCheck — spot the fake, learn the tell" },
      { name: "description", content: "Play quick challenges and learn to spot AI-generated media." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const game = useGame();
  const dailyDone = game.dailyDate === todayKey();

  return (
    <PageShell>
      <div className="home-layout mx-auto w-full max-w-5xl">
        <header className="home-intro">
          <h1>Can you tell what’s <span>real</span>?</h1>
          <p>Spot AI-generated media and learn what gives it away.</p>
        </header>

        <section className="spot-card" aria-labelledby="spot-title">
          <div>
            <h2 id="spot-title">Spot It</h2>
            <p>8 challenges · 20 seconds each</p>
            <Link to="/play/spot" className="game-btn spot-action">
              <Play size={18} fill="currentColor" aria-hidden="true" /> Play now
            </Link>
          </div>
          <div className="spot-art" aria-hidden="true">
            <span className="art-orbit" />
            <span className="art-tile art-robot"><Bot /></span>
            <span className="art-tile art-lens"><ScanLine /><Eye /></span>
            <span className="art-tile art-check"><Check /></span>
            <Sparkles className="art-sparkles" />
          </div>
        </section>

        <div className="mode-grid">
          <ModeCard icon={Bot} title="Human vs. AI" subtitle="Take on Gemini with the same cards." tone="coral">
            <Link to="/play/human" className="game-btn mode-action">Start battle</Link>
          </ModeCard>
          <ModeCard icon={CalendarDays} title="Daily Challenge" subtitle={dailyDone ? "Today’s challenge is complete." : "Three fresh cards every day."} tone="amber">
            <Link to="/play/daily" className="game-btn mode-action">{dailyDone ? "Replay" : "Play daily"}</Link>
          </ModeCard>
          <ModeCard icon={Users} title="Classroom" subtitle="Play a class game together." tone="blue">
            <Link to="/join" className="game-btn mode-action">Join</Link>
            <Link to="/classroom" className="game-btn mode-action mode-action-secondary">Create</Link>
          </ModeCard>
        </div>

        <PlayerStrip game={game} />
      </div>
    </PageShell>
  );
}
