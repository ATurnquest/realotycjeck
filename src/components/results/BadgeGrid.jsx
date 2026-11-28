import { CalendarCheck, Flame, Radar, Swords, Target, Zap } from "lucide-react";
import { BADGES } from "@/lib/gameEngine";

const ICONS = { Radar, Target, Flame, Swords, CalendarCheck, Zap };

export default function BadgeGrid({ game }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {BADGES.map((badge) => {
        const earned = badge.test(game);
        const Icon = ICONS[badge.icon];
        return (
          <div
            key={badge.id}
            className={`rounded-2xl border p-3 text-center transition-colors ${
              earned ? "border-primary/40 bg-primary/12" : "border-white/10 bg-white/[0.02] opacity-55"
            }`}
          >
            <Icon className={`mx-auto h-5 w-5 ${earned ? "text-primary" : "text-white/30"}`} />
            <p className="mt-2 text-[10.5px] font-medium leading-tight text-white">{badge.name}</p>
            <p className="mt-0.5 text-[9px] leading-tight text-white/40">{badge.hint}</p>
          </div>
        );
      })}
    </div>
  );
}