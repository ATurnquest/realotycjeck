import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { DIFFICULTIES, TOPICS } from "@/lib/gameData";

const COUNTS = [4, 6, 8];

function Chip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
        active
          ? "border-primary/60 bg-primary/20 text-white"
          : "border-white/12 bg-white/[0.04] text-white/60 hover:bg-white/[0.08]"
      }`}
    >
      {children}
    </button>
  );
}

export default function SetupForm({ onGenerate, busy }) {
  const [topic, setTopic] = useState("Mixed");
  const [difficulty, setDifficulty] = useState("Mixed");
  const [count, setCount] = useState(6);

  return (
    <div className="panel p-5">
      <p className="eyebrow">Step 1 · topic</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {["Mixed", ...TOPICS].map((item) => (
          <Chip key={item} active={topic === item} onClick={() => setTopic(item)}>{item}</Chip>
        ))}
      </div>

      <p className="eyebrow mt-5">Step 2 · difficulty</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {["Mixed", ...DIFFICULTIES].map((item) => (
          <Chip key={item} active={difficulty === item} onClick={() => setDifficulty(item)}>{item}</Chip>
        ))}
      </div>

      <p className="eyebrow mt-5">Step 3 · rounds</p>
      <div className="mt-2.5 flex gap-2">
        {COUNTS.map((item) => (
          <Chip key={item} active={count === item} onClick={() => setCount(item)}>{item}</Chip>
        ))}
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => onGenerate({ topic, difficulty, count })}
        className="game-btn mt-6 h-14 w-full rounded-[18px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[15px] text-white glow"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {busy ? "Building game" : "Generate game"}
      </button>
    </div>
  );
}