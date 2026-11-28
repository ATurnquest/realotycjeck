import { CalendarCheck, Flame, Radar, Swords, Target, Zap } from "lucide-react";
import { BADGES } from "@/lib/gameEngine";

const ICONS = { Radar, Target, Flame, Swords, CalendarCheck, Zap };

export default function BadgeGrid({ game }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {BADGES.map((badge) => {
        const earned = badge.test(game);
        const Icon = ICONS[badge.icon];
        return (
          <div
            key={badge.id}
            className={`rounded-2xl border p-3 text-center transition-colors ${
              earned ? "border-amber-300 bg-amber-50" : "border-border bg-muted"
            }`}
          >
            <Icon className={`mx-auto h-5 w-5 ${earned ? "text-amber-700" : "text-muted-foreground"}`} />
            <p className="mt-2 text-sm font-bold leading-tight text-foreground">{badge.name}</p>
            <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{badge.hint}</p>
          </div>
        );
      })}
    </div>
  );
}