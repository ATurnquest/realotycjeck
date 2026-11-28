import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

export default function JoinCodeForm({ onJoin, busy, error, initialCode }) {
  const [code, setCode] = useState(initialCode || "");
  const [localError, setLocalError] = useState(null);

  function submit(event) {
    event.preventDefault();
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length < 4) {
      setLocalError("Codes are six characters.");
      return;
    }
    setLocalError(null);
    onJoin(clean);
  }

  return (
    <form onSubmit={submit} className="panel p-5">
      <label htmlFor="join-code" className="eyebrow">Enter code</label>
      <input
        id="join-code"
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 6))}
        placeholder="ABC123"
        autoComplete="off"
        inputMode="text"
        className="mt-2.5 w-full rounded-2xl border border-white/12 bg-white/[0.05] py-4 text-center font-mono text-2xl uppercase tracking-[0.35em] text-white placeholder:text-white/20 focus:border-primary/60 focus:outline-none"
      />

      {(localError || error) && (
        <p className="mt-2.5 text-center text-[12px] text-rose-300">{localError || error}</p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="game-btn mt-4 h-14 w-full rounded-[18px] bg-gradient-to-r from-[#a97bff] to-[#6d5bff] text-[15px] text-white glow"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        {busy ? "Finding game" : "Join game"}
      </button>
    </form>
  );
}