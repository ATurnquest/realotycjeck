import { useEffect, useState } from "react";
import Hud from "./Hud";
import MediaCard from "./MediaCard";
import SwipeCard from "./SwipeCard";
import AnswerPad from "./AnswerPad";
import RevealSheet from "./RevealSheet";
import { geminiResult, pointsFor, summarize } from "@/lib/gameEngine";

export default function RoundScreen({ config, onFinish }) {
  const { challenges, mode, seconds } = config;
  const [index, setIndex] = useState(0);
  const [rounds, setRounds] = useState([]);
  const [revealed, setRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const challenge = challenges[index];
  const current = rounds[rounds.length - 1];
  const battle = mode === "human";

  useEffect(() => {
    if (revealed) return undefined;
    if (timeLeft <= 0) {
      answer("timeout");
      return undefined;
    }
    const timer = window.setTimeout(() => setTimeLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, revealed]);

  function answer(choice) {
    if (revealed) return;
    const verdict = challenge.verdict;
    const correct = choice === verdict;
    const gemini = geminiResult(challenge, index);
    const points = choice === "timeout" ? 0 : pointsFor({ choice, verdict, timeLeft, streak });

    setRounds((prev) => [
      ...prev,
      {
        id: challenge.id,
        label: challenge.label,
        prompt: challenge.prompt,
        verdict,
        choice,
        correct,
        points,
        tell: challenge.tell,
        explanation: challenge.explanation,
        source: challenge.source,
        geminiCorrect: gemini.correct,
        geminiPick: gemini.pick,
      },
    ]);
    setScore((value) => value + points);
    setStreak((value) => (correct ? value + 1 : choice === "unsure" ? value : 0));
    setRevealed(true);
  }

  function next() {
    if (index + 1 >= challenges.length) {
      const stats = summarize(rounds, mode);
      onFinish({
        mode,
        title: config.title,
        challenges: challenges.map((item) => ({ id: item.id, label: item.label, verdict: item.verdict, tell: item.tell })),
        rounds,
        ...stats,
        at: new Date().toISOString(),
      });
      return;
    }
    setIndex((value) => value + 1);
    setRevealed(false);
    setTimeLeft(seconds);
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <Hud
        index={index}
        total={challenges.length}
        timeLeft={timeLeft}
        score={score}
        streak={streak}
        battle={battle ? { you: rounds.filter((r) => r.correct).length, gemini: rounds.filter((r) => r.geminiCorrect).length } : null}
      />

      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="eyebrow">{challenge.label}</span>
        <span className="truncate text-[11px] text-muted-foreground">{config.title}</span>
      </div>

      <h1 className="mt-1.5 text-xl font-semibold text-foreground sm:text-2xl">{challenge.prompt}</h1>

      <div className="mt-3.5">
        <SwipeCard disabled={revealed} onSwipe={answer}>
          <MediaCard challenge={challenge} />
        </SwipeCard>
      </div>

      <div className="mt-4">
        <AnswerPad onAnswer={answer} disabled={revealed} />
      </div>

      {revealed && current && (
        <RevealSheet round={current} isLast={index + 1 >= challenges.length} onNext={next} battle={battle} />
      )}
    </div>
  );
}