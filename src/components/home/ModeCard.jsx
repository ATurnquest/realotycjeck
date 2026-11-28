import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export default function ModeCard({ to, icon: Icon, title, subtitle, badge, tone }) {
  return (
    <Link
      to={to}
      className={`group relative overflow-hidden rounded-[26px] border p-4 transition-transform duration-150 active:scale-[0.98] ${tone}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/10 text-white">
          <Icon className="h-5 w-5" />
        </span>
        {badge ? <span className="chip">{badge}</span> : null}
      </div>
      <p className="mt-3.5 font-heading text-[15px] font-semibold text-white">{title}</p>
      <p className="mt-0.5 pr-6 text-[11.5px] leading-snug text-white/55">{subtitle}</p>
      <ArrowRight className="absolute bottom-4 right-4 h-4 w-4 text-white/30 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}