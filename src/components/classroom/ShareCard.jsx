import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, Play, RefreshCw } from "lucide-react";

export default function ShareCard({ room, onNew }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/join?code=${room.code}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="panel-strong relative overflow-hidden p-6 text-center">
      <div className="pointer-events-none absolute -top-20 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl animate-glow" aria-hidden="true" />

      <p className="eyebrow relative">Game ready</p>
      <p className="relative mt-3 font-mono text-4xl font-bold tracking-[0.22em] text-white">{room.code}</p>
      <p className="relative mt-2 text-[11.5px] text-white/50">
        {room.topic} · {room.difficulty} · {room.count} rounds
      </p>

      <div className="relative mt-5 space-y-2">
        <button
          type="button"
          onClick={copy}
          className="game-btn h-12 w-full rounded-[16px] border border-white/15 bg-white/[0.06] text-[13px] text-white hover:bg-white/10"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
          {copied ? "Link copied" : "Copy join link"}
        </button>

        <Link
          to="/play/classroom"
          className="game-btn h-12 w-full rounded-[16px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[13px] text-white"
        >
          <Play className="h-4 w-4" /> Play now
        </Link>

        <button
          type="button"
          onClick={onNew}
          className="inline-flex items-center gap-1.5 pt-2 text-[11px] text-white/45 hover:text-white"
        >
          <RefreshCw className="h-3 w-3" /> Build another
        </button>
      </div>
    </div>
  );
}