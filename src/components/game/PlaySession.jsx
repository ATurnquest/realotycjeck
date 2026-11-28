import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import RoundScreen from "./RoundScreen";
import { resolveRound } from "@/lib/gameEngine";
import { getGame } from "@/lib/gameStore";
import { quizToGameConfig } from "@/lib/backendGameAdapter";
import { createLiveBattle } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";

export default function PlaySession({ mode, onFinish }) {
  const auth = useAuth();
  const startBattle = useServerFn(createLiveBattle);
  const [config, setConfig] = useState(() => {
    const classroom = getGame().classroom;
    if (mode === "classroom" && classroom?.live) {
      return quizToGameConfig({
        quiz: classroom.quiz,
        sessionId: classroom.sessionId,
        title: `Class ${classroom.code}`,
      });
    }
    return mode === "human" ? null : resolveRound(mode, classroom);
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

  if (mode === "human" && !auth.isLoadingAuth && !auth.isAuthenticated) {
    return (
      <div className="panel mx-auto max-w-md p-6 text-center">
        <p className="font-heading text-lg font-semibold text-white">Sign in for a live Gemini battle</p>
        <p className="mt-1.5 text-[12.5px] text-white/55">Live AI requests are authenticated and never simulated.</p>
        <button type="button" onClick={auth.navigateToLogin} className="game-btn mt-5 h-12 w-full rounded-[16px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[14px] text-white">
          Sign in
        </button>
      </div>
    );
  }

  if (mode === "human" && !config) {
    return <div className="panel mx-auto max-w-md p-6 text-center text-[12.5px] text-white/60">{error || "Generating a sourced live battle…"}</div>;
  }

  if (!config) {
    return (
      <div className="panel mx-auto max-w-md p-6 text-center">
        <p className="font-heading text-lg font-semibold text-white">No class game loaded</p>
        <p className="mt-1.5 text-[12.5px] text-white/55">Enter the six-character code from your teacher.</p>
        <Link
          to="/join"
          className="game-btn mt-5 h-12 w-full rounded-[16px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[14px] text-white"
        >
          Enter a code
        </Link>
      </div>
    );
  }

  return <RoundScreen config={config} onFinish={onFinish} />;
}
