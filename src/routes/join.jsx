import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Users } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import JoinCodeForm from "@/components/classroom/JoinCodeForm";
import { saveClassroom } from "@/lib/gameStore";
import { joinLiveClassroom } from "@/lib/server-fns";

export const Route = createFileRoute("/join")({
  ssr: false,
  validateSearch: (search) => ({
    code: typeof search.code === "string" ? search.code.toUpperCase() : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Join a class game · RealityCheck" },
      { name: "description", content: "Enter the six-character code from your teacher and start playing." },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const navigate = useNavigate();
  const { code } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const joinClassroom = useServerFn(joinLiveClassroom);

  async function join(clean) {
    setBusy(true);
    setError(null);
    try {
      const joined = await joinClassroom({ data: { code: clean } });
      saveClassroom({
        code: joined.room.code,
        topic: joined.room.topic,
        difficulty: joined.room.difficulty,
        count: joined.room.questionCount,
        live: true,
        quiz: joined.quiz,
        sessionId: joined.sessionId,
      });
      navigate({ to: "/play/classroom" });
    } catch (cause) {
      setError(cause?.message || "Could not reach that game. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-md">
        <div className="text-center animate-fade-up">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#a97bff] to-[#5b4bff] text-white glow">
            <Users className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold text-white">Join a class game</h1>
          <p className="mt-1.5 text-[12.5px] text-white/55">Ask your teacher for the code. No account needed.</p>
        </div>

        <div className="mt-6 animate-fade-up animate-delay-1">
          <JoinCodeForm onJoin={join} busy={busy} error={error} initialCode={code} />
        </div>

        <div className="panel mt-3 flex items-center justify-between gap-3 p-4 animate-fade-up animate-delay-2">
          <div>
            <p className="text-[12.5px] font-medium text-white">Teaching this?</p>
            <p className="text-[11px] text-white/45">Build a game in three taps.</p>
          </div>
          <Link
            to="/classroom"
            className="game-btn h-10 shrink-0 rounded-xl border border-white/12 px-3 text-[11.5px] text-white/75 hover:bg-white/[0.06]"
          >
            Create <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
