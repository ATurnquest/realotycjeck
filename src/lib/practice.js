import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { practiceChallenge, resolvePractice } from "./practice.server";
import { pointsFor } from "./gameEngine";
import { DIFFICULTIES, TOPICS } from "./gameData";

export const startPractice = createServerFn({ method: "GET" })
  .validator(z.object({
    mode: z.enum(["spot", "daily", "classroom"]),
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
    classroom: z.object({
      code: z.string().regex(/^[A-Z2-9]{6}$/u),
      topic: z.enum(["Mixed", ...TOPICS]),
      difficulty: z.enum(["Mixed", ...DIFFICULTIES]),
      count: z.number().int().min(1).max(12),
    }).optional(),
  }))
  .handler(({ data }) => {
    const config = resolvePractice(data);
    if (!config) return null;
    return {
      ...config,
      challenges: config.challenges.map(({ verdict: _verdict, tell: _tell, explanation: _explanation, source: _source, sources: _sources, visualLesson: _visualLesson, ...challenge }) => challenge),
    };
  });

export const gradePractice = createServerFn({ method: "POST" })
  .validator(z.object({
    id: z.string().max(100),
    choice: z.enum(["ai", "human", "unsure", "timeout"]),
    timeLeft: z.number().min(0).max(20),
    streak: z.number().int().min(0).max(12),
  }))
  .handler(({ data }) => {
    const challenge = practiceChallenge(data.id);
    if (!challenge) throw new Error("Practice challenge not found");
    const { id, label, prompt, verdict, tell, explanation } = challenge;
    return {
      id, label, prompt, verdict, tell, explanation,
      choice: data.choice,
      correct: data.choice === verdict,
      points: data.choice === "timeout" ? 0 : pointsFor({ ...data, verdict }),
      source: challenge.source,
      ...(challenge.visualLesson ? { visualLesson: challenge.visualLesson } : {}),
      ...(challenge.sources?.length ? { sources: challenge.sources } : {}),
    };
  });
