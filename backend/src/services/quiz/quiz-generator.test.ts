import assert from "node:assert/strict";
import test from "node:test";

import { MockAIProvider } from "../../providers/mock/mock-ai-provider.js";
import { InMemoryQuizRepository } from "../../repositories/in-memory.js";
import type { RuntimeContext } from "../../utils/ids.js";
import { QuizGeneratorService } from "./quiz-generator.js";

function runtime(): RuntimeContext {
  let id = 0;
  return { now: () => new Date("2026-01-01Z"), id: () => `id-${++id}` };
}

const input = {
  topic: "verification",
  difficulty: "beginner" as const,
  questionCount: 1,
  targetAudience: "students",
  categories: ["verification_strategy" as const],
};

test("quiz generation stores private answers but returns a safe student projection", async () => {
  const repositories = new InMemoryQuizRepository();
  const ai = new MockAIProvider({ structured: [{
    title: "Verification Quiz",
    description: "Practice checking factual claims.",
    questions: [{
      prompt: "What should you do before sharing an unsupported claim?",
      kind: "single_choice",
      choices: ["Share it", "Verify reliable sources"],
      correctChoiceIndex: 1,
      explanation: "Check primary and independent sources before sharing.",
      topic: "verification",
      difficulty: "beginner",
      category: "verification_strategy",
      sourceIds: [],
      authorshipBasis: "not_applicable",
      provenanceNotes: "Team-created scenario.",
    }],
  }] });
  const service = new QuizGeneratorService({ ai, repository: repositories, runtime: runtime() });
  const quiz = await service.generate(input);
  assert.equal("correctChoiceId" in quiz.questions[0]!, false);
  assert.equal("explanation" in quiz.questions[0]!, false);
  assert.equal(JSON.stringify(quiz).includes("Check primary"), false);

  const stored = await repositories.getById(quiz.id);
  assert.ok(stored?.quiz.questions[0]?.correctChoiceId);
  assert.ok(stored?.quiz.questions[0]?.explanation);
});

test("invalid generated answer indices fall back to curated content", async () => {
  const ai = new MockAIProvider({ structured: [{
    title: "Invalid Quiz",
    description: "This draft is structurally shaped but semantically invalid.",
    questions: [{
      prompt: "This prompt is long enough to pass structural validation?",
      kind: "single_choice",
      choices: ["A", "B"],
      correctChoiceIndex: 5,
      explanation: "This explanation is long enough for schema validation.",
      topic: "verification",
      difficulty: "beginner",
      category: "verification_strategy",
      sourceIds: [],
      authorshipBasis: "not_applicable",
      provenanceNotes: "Team-created invalid test.",
    }],
  }] });
  const service = new QuizGeneratorService({
    ai,
    repository: new InMemoryQuizRepository(),
    runtime: runtime(),
  });
  const quiz = await service.generate(input);
  assert.match(quiz.title, /AI Literacy Practice/);
});
