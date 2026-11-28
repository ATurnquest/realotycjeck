import assert from "node:assert/strict";
import test from "node:test";

import type { Quiz, QuizSession } from "../../types/quiz.js";
import { ScoringService } from "./scoring-service.js";

test("scoring calculates category performance and confidence calibration", async () => {
  const quiz: Quiz = {
    id: "quiz",
    title: "Quiz",
    description: "Quiz",
    createdAt: "2026-01-01T00:00:00.000Z",
    version: 1,
    questions: [{
      id: "q1",
      kind: "single_choice",
      prompt: "Question",
      choices: [{ id: "a", text: "A" }, { id: "b", text: "B" }],
      correctChoiceId: "b",
      explanation: "Explanation",
      topic: "verification",
      difficulty: "beginner",
      category: "verification_strategy",
    }],
  };
  const session: QuizSession = {
    id: "session",
    quizId: "quiz",
    startedAt: "2026-01-01T00:00:00.000Z",
    answers: [{
      questionId: "q1",
      choiceId: "b",
      confidence: 0.8,
      submittedAt: "2026-01-01T00:01:00.000Z",
    }],
  };
  const result = await new ScoringService().calculate(quiz, session);
  assert.equal(result.percentage, 100);
  assert.equal(result.byCategory[0]?.percentage, 100);
  assert.equal(result.confidenceCalibration, 96);
});
