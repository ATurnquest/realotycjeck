import { Bot, HelpCircle, ShieldCheck } from "lucide-react";

export default function AnswerPad({ onAnswer, disabled, options }) {
  if (options?.length) {
    return (
      <div className="space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {options.map((option, index) => (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              onClick={() => onAnswer(option.id)}
              className="game-btn min-h-[58px] justify-start rounded-[18px] border border-border bg-muted px-4 text-left text-[12.5px] text-foreground hover:bg-muted"
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/20 font-mono text-[10px] text-primary">{String.fromCharCode(65 + index)}</span>
              {option.text}
            </button>
          ))}
        </div>
        <button type="button" disabled={disabled} onClick={() => onAnswer("unsure")} className="game-btn h-12 w-full rounded-[18px] border border-border bg-muted text-[13px] text-muted-foreground hover:bg-muted">
          <HelpCircle className="h-4 w-4" /> I&rsquo;m unsure
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAnswer("ai")}
          className="game-btn h-[68px] flex-col gap-1 rounded-[22px] border border-[#efb6bf] bg-[#ffd8dc] text-[#912c43] shadow-[inset_0_-3px_#efb6bf]"
        >
          <Bot className="h-5 w-5 text-rose-700" />
          <span className="text-[13px]">AI-generated</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onAnswer("human")}
          className="game-btn h-[68px] flex-col gap-1 rounded-[22px] border border-[#a2d8bb] bg-[#d0f5df] text-[#19603f] shadow-[inset_0_-3px_#a2d8bb]"
        >
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <span className="text-[13px]">Authentic</span>
        </button>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onAnswer("unsure")}
        className="game-btn h-12 w-full rounded-[18px] border border-border bg-muted text-[13px] text-muted-foreground hover:bg-muted"
      >
        <HelpCircle className="h-4 w-4" /> I'm unsure
      </button>

      <p className="text-center text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        Swipe left for AI · right for real
      </p>
    </div>
  );
}
