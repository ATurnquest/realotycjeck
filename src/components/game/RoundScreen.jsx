import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import Hud from "./Hud";
import MediaCard from "./MediaCard";
import SwipeCard from "./SwipeCard";
import AnswerPad from "./AnswerPad";
import RevealSheet from "./RevealSheet";
import { pointsFor, summarize } from "@/lib/gameEngine";
import { submissionToRound } from "@/lib/backendGameAdapter";
import { challengeLiveAI, getLiveFeedback, getLiveResults, submitLiveAnswer } from "@/lib/server-fns";

export default function RoundScreen({ config, onFinish }) {
  const { challenges, mode, seconds } = config;
  const [index, setIndex] = useState(0);
  const [rounds, setRounds] = useState([]);
  const [revealed, setRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submitAnswer = useServerFn(submitLiveAnswer);
  const challengeAI = useServerFn(challengeLiveAI);
  const loadResults = useServerFn(getLiveResults);
  const loadFeedback = useServerFn(getLiveFeedback);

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

  async function answer(choice) {
    if (revealed || submitting) return;
    if (config.live) {
      setSubmitting(true);
      setError(null);
      try {
        const abstained = choice === "unsure" || choice === "timeout";
        const submission = await submitAnswer({
          data: {
            sessionId: config.sessionId,
            questionId: challenge.id,
            ...(abstained ? { abstained: true, confidence: 0 } : { choiceId: choice, confidence: 0.7 }),
          },
        });
        let ai = null;
        let aiUnavailable = false;
        if (battle) {
          try {
            ai = await challengeAI({ data: { sessionId: config.sessionId, questionId: challenge.id } });
          } catch {
            aiUnavailable = true;
          }
        }
        const points = abstained ? (choice === "unsure" ? 25 : 0) : submission.isCorrect
          ? 100 + Math.round(Math.min(60, Math.max(0, timeLeft) * 2)) + (streak >= 3 ? 25 : 0)
          : 0;
        const round = submissionToRound({ challenge, choice, submission, ai, aiUnavailable, points });
        setRounds((prev) => [...prev, round]);
        setScore((value) => value + points);
        setStreak((value) => (submission.isCorrect ? value + 1 : abstained ? value : 0));
        setRevealed(true);
      } catch (cause) {
        setError(cause?.message || "Could not submit this answer.");
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const verdict = challenge.verdict;
    const correct = choice === verdict;
    const gemini = { correct: false, pick: null };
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

  async function next() {
    if (index + 1 >= challenges.length) {
      const localStats = summarize(rounds, mode);
      const [resultOutcome, feedbackOutcome] = config.live
        ? await Promise.allSettled([
            loadResults({ data: { sessionId: config.sessionId } }),
            loadFeedback({ data: { sessionId: config.sessionId } }),
          ])
        : [];
      const authoritative = resultOutcome?.status === "fulfilled" ? resultOutcome.value : null;
      const feedback = feedbackOutcome?.status === "fulfilled" ? feedbackOutcome.value : null;
      onFinish({
        mode,
        title: config.title,
        challenges: challenges.map((item) => ({ id: item.id, label: item.label, verdict: item.verdict, tell: item.tell })),
        rounds,
        ...localStats,
        ...(authoritative ? {
          correct: authoritative.correct,
          total: authoritative.total,
          accuracy: authoritative.percentage,
          confidenceCalibration: authoritative.confidenceCalibration,
          completed: authoritative.completed,
        } : {}),
        ...(feedback ? { feedback } : {}),
        ...(config.live ? { live: true, sessionId: config.sessionId } : {}),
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
        <span className="truncate text-[11px] text-white/35">{config.title}</span>
      </div>

      <h1 className="mt-1.5 text-xl font-semibold text-white sm:text-2xl">{challenge.prompt}</h1>

      {challenge.kind !== "question" && (
        <div className="mt-3.5">
          <SwipeCard disabled={revealed || submitting || config.live} onSwipe={answer}>
            <MediaCard challenge={challenge} />
          </SwipeCard>
        </div>
      )}

      <div className="mt-4">
        <AnswerPad onAnswer={answer} disabled={revealed || submitting} options={challenge.options} />
        {error && <p className="mt-2 text-center text-[12px] text-rose-300">{error}</p>}
      </div>

      {revealed && current && (
        <RevealSheet round={current} isLast={index + 1 >= challenges.length} onNext={next} battle={battle} />
      )}
    </div>
  );
}
