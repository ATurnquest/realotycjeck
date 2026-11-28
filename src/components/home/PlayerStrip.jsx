import { Flame, Sparkles, Trophy, Zap } from "lucide-react";

export default function PlayerStrip({ game }) {
  const items = [
    { icon: Zap, label: "XP", value: game.xp, tone: "purple" },
    { icon: Flame, label: "Streak", value: `${game.streak}d`, tone: "amber" },
    { icon: Sparkles, label: "Last score", value: game.lastScore ?? "—", tone: "blue" },
    { icon: Trophy, label: "Best score", value: game.bestScore || "—", tone: "green" },
  ];

  return (
    <dl className="player-stats" aria-label="Player statistics">
      {items.map(({ icon: Icon, label, value, tone }) => (
        <div key={label} className={`player-stat tone-${tone}`}>
          <Icon aria-hidden="true" />
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
