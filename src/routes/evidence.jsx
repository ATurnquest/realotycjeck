import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Search } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { useAuth } from "@/lib/AuthContext";
import { researchLiveEvidence } from "@/lib/server-fns";

export const Route = createFileRoute("/evidence")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Evidence investigation · RealityCheck" },
      { name: "description", content: "Investigate a factual claim using cited web evidence." },
    ],
  }),
  component: EvidencePage,
});

function EvidencePage() {
  const [statement, setStatement] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const auth = useAuth();
  const investigate = useServerFn(researchLiveEvidence);

  async function submit(event) {
    event.preventDefault();
    if (!auth.isAuthenticated) {
      auth.navigateToLogin();
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await investigate({ data: { statement } }));
    } catch (cause) {
      setError(cause?.message || "The evidence investigation could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  const claim = result?.claims?.[0];

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div className="animate-fade-up">
          <p className="eyebrow">Evidence lab</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Investigate a claim</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
            RealityCheck searches for evidence, cites its sources, and explains what the evidence can support.
          </p>
        </div>

        <form onSubmit={submit} className="panel space-y-3 p-4 animate-fade-up animate-delay-1">
          <label htmlFor="claim" className="text-[12px] font-medium text-muted-foreground">Factual claim</label>
          <textarea
            id="claim"
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
            minLength={3}
            maxLength={2000}
            required
            rows={5}
            placeholder="Paste a specific claim you want to verify…"
            className="w-full resize-y rounded-[16px] border border-border bg-muted p-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/60"
          />
          <button
            type="submit"
            disabled={busy || statement.trim().length < 3}
            className="game-btn h-12 w-full rounded-[16px] bg-primary text-[13px] text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="h-4 w-4" /> {busy ? "Investigating…" : "Find evidence"}
          </button>
          {error && <p className="text-[12px] text-rose-700">{error}</p>}
        </form>

        {claim && (
          <section className="panel space-y-3 p-4 animate-fade-up">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Assessment</p>
              <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                {claim.verdict.replaceAll("_", " ")}
              </span>
            </div>
            <p className="text-[13px] font-medium text-foreground">{claim.claim}</p>
            <p className="text-[12px] leading-relaxed text-muted-foreground">{claim.reasoning}</p>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Evidence confidence {Math.round(claim.confidence * 100)}%
            </p>
          </section>
        )}

        {result?.sources?.length > 0 && (
          <section className="panel p-4 animate-fade-up">
            <p className="eyebrow">Retrieved sources</p>
            <ul className="mt-3 space-y-2">
              {result.sources.map((source) => (
                <li key={source.id}>
                  <a href={source.url} target="_blank" rel="noreferrer" className="flex items-start gap-2 text-[12px] text-primary hover:underline">
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{source.title || source.url}</span>
                  </a>
                  {claim?.evidence?.filter((item) => item.sourceId === source.id).map((item) => (
                    <blockquote key={item.excerpt} className="mt-1 border-l-2 pl-2 text-sm text-muted-foreground">
                      {item.excerpt}
                    </blockquote>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageShell>
  );
}
