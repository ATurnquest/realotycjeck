import { Flame, Sparkles, Trophy, Zap } from "lucide-react";

export default function PlayerStrip({ game }) {
  const items = [
    { icon: Flame, label: "Streak", value: `${game.streak}d` },
    { icon: Sparkles, label: "Last", value: game.lastScore ?? "—" },
    { icon: Trophy, label: "Best", value: game.bestScore || "—" },
    { icon: Zap, label: "XP", value: game.xp },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {items.map(({ icon: Icon, label, value }) => (
        <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.03] px-2 py-2.5 text-center">
          <Icon className="mx-auto h-3.5 w-3.5 text-white/35" />
          <p className="mt-1 font-heading text-sm font-semibold text-white">{value}</p>
          <p className="text-[9px] uppercase tracking-[0.14em] text-white/30">{label}</p>
        </div>
      ))}
    </div>
  );
}