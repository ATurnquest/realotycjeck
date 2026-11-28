import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import SetupForm from "@/components/classroom/SetupForm";
import ShareCard from "@/components/classroom/ShareCard";
import { saveClassroom } from "@/lib/gameStore";
import { useAuth } from "@/lib/AuthContext";
import { createLiveClassroom, joinLiveClassroom } from "@/lib/server-fns";

export const Route = createFileRoute("/classroom")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Classroom mode · RealityCheck" },
      { name: "description", content: "Generate a ready-made AI literacy game and share the join code with your class." },
    ],
  }),
  component: ClassroomPage,
});

function ClassroomPage() {
  const [room, setRoom] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const auth = useAuth();
  const createClassroom = useServerFn(createLiveClassroom);
  const joinClassroom = useServerFn(joinLiveClassroom);

  async function generate({ topic, difficulty, count }) {
    setBusy(true);
    setError(null);
    try {
      if (!auth.isAuthenticated) {
        auth.navigateToLogin();
        return;
      }
      const published = await createClassroom({ data: { topic, difficulty, count } });
      const joined = await joinClassroom({ data: { code: published.room.code } });
      const next = {
        code: published.room.code,
        topic,
        difficulty,
        count,
        live: true,
        quiz: joined.quiz,
        sessionId: joined.sessionId,
      };
      saveClassroom(next);
      setRoom(next);
    } catch (cause) {
      setError(cause?.message || "Could not create the game. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-md">
        <div className="animate-fade-up">
          <p className="eyebrow">Classroom mode</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Build a class game</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
            Pick a topic and difficulty. The rounds are ready. Share the code and the class plays instantly.
          </p>
        </div>

        <div className="mt-6 animate-fade-up animate-delay-1">
          {room ? <ShareCard room={room} onNew={() => setRoom(null)} /> : <SetupForm onGenerate={generate} busy={busy} />}
        </div>

        {error && <p className="mt-3 text-center text-[12px] text-rose-700">{error}</p>}

        <div className="panel mt-3 p-4 text-center animate-fade-up animate-delay-2">
          <p className="text-[11.5px] text-muted-foreground">Students open the join screen and type the code.</p>
          <Link to="/join" className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-primary hover:underline">
            Open join screen <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
