import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import PlaySession from "@/components/game/PlaySession";
import { saveRound } from "@/lib/gameStore";

export const Route = createFileRoute("/play/$mode")({
  ssr: false,
  beforeLoad: ({ params }) => { if (params.mode === "classroom") throw redirect({ to: "/" }); },
  head: () => ({ meta: [{ title: "Playing · RealityCheck" }] }),
  component: PlayPage,
});

const LABELS = {
  spot: "Spot It",
  daily: "Daily Challenge",
  human: "Human vs. AI",
  classroom: "Classroom",
};

function PlayPage() {
  const { mode } = Route.useParams();
  const navigate = useNavigate();

  function finish(result) {
    saveRound(result);
    navigate({ to: result.mode === "human" ? "/battle" : "/results" });
  }

  return (
    <PageShell>
      <div className="mx-auto mb-4 flex w-full max-w-xl items-center justify-between">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary">
          <ChevronLeft className="h-4 w-4" /> Exit
        </Link>
        <span className="chip">{LABELS[mode] || "Spot It"}</span>
      </div>
      <PlaySession key={mode} mode={mode} onFinish={finish} />
    </PageShell>
  );
}