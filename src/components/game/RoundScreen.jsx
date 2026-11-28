import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import Hud from "./Hud";
import MediaCard from "./MediaCard";
import SwipeCard from "./SwipeCard";
import AnswerPad from "./AnswerPad";
import RevealSheet from "./RevealSheet";
import { pointsFor, summarize } from "@/lib/gameEngine";
import { submissionToRound } from "@/lib/backendGameAdapter";
import { gradePractice } from "@/lib/practice";
import { challengeLiveAI, getLiveFeedback, getLiveResults, submitLiveAnswer } from "@/lib/server-fns";

export default function RoundScreen({ config, onFinish }) {
  const { challenges, mode, seconds } = config;
  const [index, setIndex] = useState(0);
  const [rounds, setRounds] = useState([]);
  const [readyImageId, setReadyImageId] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState(null);
  const grade = useServerFn(gradePractice);
  const submitAnswer = useServerFn(submitLiveAnswer);
  const challengeAI = useServerFn(challengeLiveAI);
  const loadResults = useServerFn(getLiveResults);
  const loadFeedback = useServerFn(getLiveFeedback);

  const challenge = challenges[index];
  const imageRequired = challenge.kind === "image" || challenge.category === "image_detection";
  const imagePending = imageRequired && readyImageId !== challenge.id;
  const current = rounds[rounds.length - 1];
  const battle = mode === "human";

  useEffect(() => {
    if (revealed || submitting || imagePending) return undefined;
    if (timeLeft <= 0) {
      answer("timeout");
      return undefined;
    }
    const timer = window.setTimeout(() => setTimeLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, revealed, submitting, imagePending]);

  async function answer(choice) {
    if (revealed || inFlight.current || imagePending) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      let round;
      if (config.live) {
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
            ai = await challengeAI({ data: { sessionId: config.sessionId, questionId: challenge.id, proof: config.proof } });
          } catch {
            aiUnavailable = true;
          }
        }
        const points = choice === "timeout" ? 0 : pointsFor({
          choice,
          verdict: submission.isCorrect ? choice : null,
          timeLeft,
          streak,
        });
        round = submissionToRound({ challenge, choice, submission, ai, aiUnavailable, points });
      } else {
        round = await grade({ data: { id: challenge.id, choice, timeLeft, streak } });
      }
      setRounds((prev) => [...prev, round]);
      setScore((value) => value + round.points);
      setStreak((value) => (round.correct ? value + 1 : choice === "unsure" ? value : 0));
      setRevealed(true);
    } catch (cause) {
      setError(cause?.message || "Could not submit this answer.");
      setTimeLeft((remaining) => Math.max(remaining, 5));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  async function next() {
    if (finishing) return;
    if (index + 1 >= challenges.length) {
      setFinishing(true);
      const localStats = summarize(rounds, mode);
      const [resultOutcome, feedbackOutcome] = config.live
        ? await Promise.allSettled([
            loadResults({ data: { sessionId: config.sessionId } }),
            ...(battle ? [loadFeedback({ data: { sessionId: config.sessionId, proof: config.proof } })] : []),
          ])
        : [];
      const authoritative = resultOutcome?.status === "fulfilled" ? resultOutcome.value : null;
      const feedback = feedbackOutcome?.status === "fulfilled" ? feedbackOutcome.value : null;
      onFinish({
        mode,
        title: config.title,
        challenges: challenges.map((item) => ({ id: item.id, label: item.label })),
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
        <span className="truncate text-[11px] text-muted-foreground">{config.title}</span>
      </div>

      {!config.live && challenge.kind !== "image" && <p className="mt-1 text-xs text-muted-foreground">Illustrative practice example</p>}
      <h1 className="mt-1.5 text-xl font-semibold text-foreground sm:text-2xl">{challenge.prompt}</h1>

      {challenge.kind === "question" && imageRequired && (
        <div className="mt-3.5">
          <MediaCard challenge={{ ...challenge, kind: "image", media: challenge.media || {} }} onImageReady={() => setReadyImageId(challenge.id)} />
        </div>
      )}
      {challenge.kind !== "question" && (
        <div className="mt-3.5">
          <SwipeCard disabled={revealed || submitting || imagePending || config.live} onSwipe={answer}>
            <MediaCard challenge={challenge} onImageReady={() => setReadyImageId(challenge.id)} />
          </SwipeCard>
        </div>
      )}

      <div className="mt-4">
        <AnswerPad onAnswer={answer} disabled={revealed || submitting || imagePending} options={challenge.options} />
        {submitting && <p role="status" className="mt-2 text-center text-sm text-muted-foreground">Checking your answer…</p>}
        {error && <p role="alert" className="mt-2 text-center text-sm text-rose-700">{error}</p>}
      </div>

      {revealed && current && (
        <RevealSheet round={current} isLast={index + 1 >= challenges.length} onNext={next} battle={battle} busy={finishing} />
      )}
    </div>
  );
}
