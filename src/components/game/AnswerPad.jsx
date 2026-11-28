import { Bot, HelpCircle, ShieldCheck } from "lucide-react";

export default function AnswerPad({ onAnswer, disabled }) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAnswer("ai")}
          className="game-btn h-[68px] flex-col gap-1 rounded-[22px] border border-rose-400/25 bg-gradient-to-b from-rose-500/25 to-rose-500/5 text-white hover:border-rose-400/50"
        >
          <Bot className="h-5 w-5 text-rose-200" />
          <span className="text-[13px]">AI-generated</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onAnswer("human")}
          className="game-btn h-[68px] flex-col gap-1 rounded-[22px] border border-emerald-400/25 bg-gradient-to-b from-emerald-500/25 to-emerald-500/5 text-white hover:border-emerald-400/50"
        >
          <ShieldCheck className="h-5 w-5 text-emerald-200" />
          <span className="text-[13px]">Authentic</span>
        </button>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onAnswer("unsure")}
        className="game-btn h-12 w-full rounded-[18px] border border-white/12 bg-white/[0.05] text-[13px] text-white/70 hover:bg-white/[0.09]"
      >
        <HelpCircle className="h-4 w-4" /> I'm unsure
      </button>

      <p className="text-center text-[10px] uppercase tracking-[0.18em] text-white/25">
        Swipe left for AI · right for real
      </p>
    </div>
  );
}