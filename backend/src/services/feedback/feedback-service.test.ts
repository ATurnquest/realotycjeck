import assert from "node:assert/strict";
import test from "node:test";

import {
  InMemoryQuizRepository,
  InMemoryQuizSessionRepository,
  InMemoryResultRepository,
} from "../../repositories/in-memory.js";
import { QuizGeneratorService } from "../quiz/quiz-generator.js";
import { QuizSessionService } from "../quiz/quiz-session-service.js";
import { ScoringService } from "../scoring/scoring-service.js";
import { FeedbackService } from "./feedback-service.js";

test("feedback is based on deterministic scoring and recommends weak topics", async () => {
  let id = 0;
  const runtime = { now: () => new Date("2026-01-01Z"), id: () => `id-${++id}` };
  const quizzes = new InMemoryQuizRepository();
  const sessions = new InMemoryQuizSessionRepository();
  const results = new InMemoryResultRepository();
  const scoring = new ScoringService(results);
  const quiz = await new QuizGeneratorService({ repository: quizzes, runtime }).generate({
    topic: "fact checking",
    difficulty: "beginner",
    questionCount: 1,
    targetAudience: "students",
    categories: ["fact_checking"],
  });
  const sessionService = new QuizSessionService(quizzes, sessions, scoring, runtime);
  const started = await sessionService.start({ quizId: quiz.id, learnerId: "learner" });
  const stored = (await quizzes.getById(quiz.id))!;
  const question = stored.quiz.questions[0]!;
  const wrong = question.choices.find((choice) => choice.id !== question.correctChoiceId)!;
  await sessionService.submit({
    sessionId: started.sessionId,
    questionId: question.id,
    choiceId: wrong.id,
    confidence: 0.9,
  });
  const feedback = await new FeedbackService(
    quizzes,
    sessions,
    results,
    scoring,
    undefined,
    runtime,
  ).get({ sessionId: started.sessionId });
  assert.match(feedback.summary, /0 of 1/);
  assert.ok(feedback.growthAreas.some((item) => item.includes("fact checking")));
  assert.equal(feedback.recommendations[0]?.priority, "high");
});
