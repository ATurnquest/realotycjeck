import { Lock } from "lucide-react";

export default function ArticleMock({ media }) {
  return (
    <div className="p-4">
      <div className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-2.5 py-1.5">
        <Lock className="h-3 w-3 text-emerald-300/70" />
        <span className="truncate font-mono text-[11px] text-white/55">{media.domain}</span>
      </div>

      <h3 className="mt-3 text-[15px] font-semibold leading-snug text-white">{media.headline}</h3>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-white/40">
        {media.byline ? <span className="text-white/60">{media.byline}</span> : null}
        {media.byline ? <span>·</span> : null}
        <span>{media.date}</span>
      </div>

      <p className="mt-2.5 text-[13px] leading-relaxed text-white/70">{media.excerpt}</p>
    </div>
  );
}