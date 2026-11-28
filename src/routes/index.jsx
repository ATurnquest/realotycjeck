import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, CalendarDays, Flame, Play, Users } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import ModeCard from "@/components/home/ModeCard";
import PlayerStrip from "@/components/home/PlayerStrip";
import { useGame, todayKey } from "@/lib/gameStore";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RealityCheck — spot the fake, learn the tell" },
      {
        name: "description",
        content: "A fast, game-like AI literacy trainer. Swipe to call AI-generated, authentic or unsure and learn the signal behind every answer.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const game = useGame();
  const dailyDone = game.dailyDate === todayKey();

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-4xl">
        <div className="flex items-end justify-between gap-4 animate-fade-up">
          <div>
            <p className="eyebrow">Spot the synthetic</p>
            <h1 className="mt-2 text-[30px] font-semibold leading-tight text-white sm:text-4xl">
              Can you tell what&rsquo;s <span className="text-gradient">real</span>?
            </h1>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/55">
              Swipe left for AI, right for authentic. Twenty seconds a round, one tell learned every time.
            </p>
          </div>
          <span className="hidden shrink-0 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-center sm:block">
            <Flame className="mx-auto h-4 w-4 text-amber-300" />
            <p className="mt-1 font-heading text-sm font-semibold text-white">{game.streak}d</p>
            <p className="text-[9px] uppercase tracking-[0.14em] text-white/40">streak</p>
          </span>
        </div>

        <Link
          to="/play/spot"
          className="group relative mt-6 block overflow-hidden rounded-[30px] border border-primary/30 bg-gradient-to-br from-primary/30 via-primary/10 to-transparent p-6 animate-fade-up animate-delay-1"
        >
          <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-primary/40 blur-3xl animate-glow" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <span className="eyebrow text-white/60">Spot It</span>
              <p className="mt-2 font-heading text-2xl font-semibold text-white">Play now</p>
              <p className="mt-1 text-[12px] text-white/60">8 challenges · 20s each · streak on the line</p>
            </div>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-[#1b1030] shadow-lg transition-transform group-hover:scale-105">
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </span>
          </div>
          <div className="relative mt-5 flex flex-wrap items-center gap-1.5">
            <span className="chip border-white/20 bg-white/10 text-white">AI-generated</span>
            <span className="text-[10px] text-white/25">or</span>
            <span className="chip border-white/20 bg-white/10 text-white">Authentic</span>
            <span className="text-[10px] text-white/25">or</span>
            <span className="chip border-white/20 bg-white/10 text-white">Unsure</span>
          </div>
        </Link>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="animate-fade-up animate-delay-2">
            <ModeCard
              to="/play/human"
              icon={Bot}
              title="Human vs. AI"
              subtitle="The same cards as Gemini. Beat the machine."
              badge="battle"
              tone="border-white/12 bg-gradient-to-br from-white/[0.09] to-white/[0.02]"
            />
          </div>

          <div className="animate-fade-up animate-delay-2">
            <ModeCard
              to="/play/daily"
              icon={CalendarDays}
              title="Daily Challenge"
              subtitle={dailyDone ? "Done today. Replay to protect the streak." : "Three cards, once a day."}
              badge={dailyDone ? "done" : "new"}
              tone="border-amber-300/25 bg-gradient-to-br from-amber-400/15 to-transparent"
            />
          </div>

          <div className="relative overflow-hidden rounded-[26px] border border-cyan-300/20 bg-gradient-to-br from-cyan-400/12 to-transparent p-4 animate-fade-up animate-delay-2">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/10 text-white">
              <Users className="h-5 w-5" />
            </span>
            <p className="mt-3.5 font-heading text-[15px] font-semibold text-white">Classroom</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-white/55">Play a class game or build one.</p>
            <div className="mt-3 flex gap-2">
              <Link to="/join" className="game-btn h-9 flex-1 rounded-xl bg-white/10 text-[11.5px] text-white hover:bg-white/15">
                Join
              </Link>
              <Link
                to="/classroom"
                className="game-btn h-9 flex-1 rounded-xl border border-white/12 text-[11.5px] text-white/70 hover:bg-white/[0.06]"
              >
                Create
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 animate-fade-up animate-delay-3">
          <PlayerStrip game={game} />
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[11px] text-white/35 animate-fade-up animate-delay-3">
          <span>Real photos are messy</span>
          <span className="text-white/15">·</span>
          <span>Models tidy everything up</span>
          <span className="text-white/15">·</span>
          <span>Always check the source</span>
        </div>
      </div>
    </PageShell>
  );
}