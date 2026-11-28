import { Link } from "@tanstack/react-router";
import { Eye, Flame, Zap } from "lucide-react";
import { useGame } from "@/lib/gameStore";

const NAV = [
  { to: "/play/spot", label: "Play" },
  { to: "/classroom", label: "Classroom" },
  { to: "/join", label: "Join" },
];

export default function SiteHeader() {
  const game = useGame();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#a97bff] to-[#5b4bff] text-white glow">
            <Eye className="h-4 w-4" />
          </span>
          <span className="font-heading text-[15px] font-semibold tracking-tight text-white">RealityCheck</span>
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-full px-3 py-1.5 text-[12px] text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <span className="chip"><Flame className="h-3 w-3 text-amber-300" /> {game.streak}</span>
          <span className="chip"><Zap className="h-3 w-3 text-primary" /> {game.xp}</span>
        </div>
      </div>
    </header>
  );
}