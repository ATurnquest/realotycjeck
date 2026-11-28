import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import RoundScreen from "./RoundScreen";
import { dateKey } from "@/lib/gameEngine";
import { getGame } from "@/lib/gameStore";
import { quizToGameConfig } from "@/lib/backendGameAdapter";
import { startPractice } from "@/lib/practice";
import { createLiveBattle } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";

export default function PlaySession({ mode, onFinish }) {
  const auth = useAuth();
  const startBattle = useServerFn(createLiveBattle);
  const loadPractice = useServerFn(startPractice);
  const [config, setConfig] = useState(() => {
    const classroom = getGame().classroom;
    if (mode === "classroom" && classroom?.live) {
      return quizToGameConfig({
        quiz: classroom.quiz,
        sessionId: classroom.sessionId,
        title: `Class ${classroom.code}`,
      });
    }
    return null;
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    if (mode !== "human" || config || !auth.isAuthenticated) return;
    let active = true;
    startBattle({ data: { count: 6 } })
      .then((started) => {
        if (active) setConfig(quizToGameConfig({ ...started, mode: "human", title: "Human vs. Gemini" }));
      })
      .catch((cause) => {
        if (active) setError(cause?.message || "Could not start the live Gemini battle.");
      });
    return () => { active = false; };
  }, [auth.isAuthenticated, config, mode, startBattle]);

  useEffect(() => {
    if (mode === "human" || config) return;
    const classroom = mode === "classroom" ? getGame().classroom : undefined;
    if (mode === "classroom" && !classroom) return;
    let active = true;
    loadPractice({
      data: { mode: mode === "daily" || mode === "classroom" ? mode : "spot", day: dateKey(), classroom },
    })
      .then((started) => { if (active) setConfig(started); })
      .catch((cause) => { if (active) setError(cause?.message || "Could not load the practice game."); });
    return () => { active = false; };
  }, [config, loadPractice, mode]);

  if (mode === "human" && !auth.isLoadingAuth && !auth.isAuthenticated) {
    return (
      <div className="panel mx-auto max-w-md p-6 text-center">
        <p className="font-heading text-lg font-semibold text-foreground">Sign in for a live Gemini battle</p>
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">Live AI requests are authenticated and never simulated.</p>
        <button type="button" onClick={auth.navigateToLogin} className="game-btn mt-5 h-12 w-full rounded-[16px] bg-primary text-[14px] text-primary-foreground">
          Sign in
        </button>
      </div>
    );
  }

  if (mode === "human" && !config) {
    return <div className="panel mx-auto max-w-md p-6 text-center text-[12.5px] text-muted-foreground">{error || "Generating a sourced live battle…"}</div>;
  }

  if (!config && (mode !== "classroom" || error)) {
    return <div role={error ? "alert" : "status"} className="panel mx-auto max-w-md p-6 text-center">{error || "Loading practice…"}</div>;
  }

  if (!config) {
    return (
      <div className="panel mx-auto max-w-md p-6 text-center">
        <p className="font-heading text-lg font-semibold text-foreground">No class game loaded</p>
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">Enter the six-character code from your teacher.</p>
        <Link
          to="/join"
          className="game-btn mt-5 h-12 w-full rounded-[16px] bg-primary text-[14px] text-primary-foreground"
        >
          Enter a code
        </Link>
      </div>
    );
  }

  return <RoundScreen config={config} onFinish={onFinish} />;
}
