import { useState } from "react";
import { Link } from "@tanstack/react-router";
import RoundScreen from "./RoundScreen";
import { resolveRound } from "@/lib/gameEngine";
import { getGame } from "@/lib/gameStore";

export default function PlaySession({ mode, onFinish }) {
  const [config] = useState(() => resolveRound(mode, getGame().classroom));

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