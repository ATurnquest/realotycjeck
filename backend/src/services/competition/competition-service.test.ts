import assert from "node:assert/strict";
import test from "node:test";

import { MockAIProvider } from "../../providers/mock/mock-ai-provider.js";
import {
  InMemoryAIChallengeCache,
  InMemoryQuizRepository,
  InMemoryQuizSessionRepository,
} from "../../repositories/in-memory.js";
import { QuizGeneratorService } from "../quiz/quiz-generator.js";
import { QuizSessionService } from "../quiz/quiz-session-service.js";
import { ScoringService } from "../scoring/scoring-service.js";
import { CompetitionService } from "./competition-service.js";

test("AI answer stays hidden until human submission and scores are deterministic", async () => {
  let id = 0;
  const runtime = { now: () => new Date("2026-01-01Z"), id: () => `id-${++id}` };
  const quizzes = new InMemoryQuizRepository();
  const sessions = new InMemoryQuizSessionRepository();
  const generator = new QuizGeneratorService({ repository: quizzes, runtime });
  const quiz = await generator.generate({
    topic: "verification",
    difficulty: "beginner",
    questionCount: 1,
    targetAudience: "students",
    categories: ["image_detection"],
  });
  const started = await new QuizSessionService(
    quizzes,
    sessions,
    new ScoringService(),
    runtime,
  ).start({ quizId: quiz.id });
  const question = quiz.questions[0]!;
  const stored = (await quizzes.getById(quiz.id))!;
  const correctId = stored.quiz.questions[0]!.correctChoiceId;
  const mock = new MockAIProvider({ structured: [{
      selectedChoiceId: correctId,
      confidence: 0.75,
      explanation: "The image looks like a photograph.",
    }] });
  const generate = mock.generateStructured.bind(mock);
  mock.generateStructured = (request) => {
    assert.deepEqual(JSON.parse(request.prompt), { question: question.prompt, choices: question.choices });
    assert.equal(request.image?.mimeType, "image/jpeg");
    assert.equal(`data:image/jpeg;base64,${request.image?.base64Data}`, question.imageUrl);
    return generate(request);
  };
  assert.ok(question.imageUrl?.startsWith("data:image/jpeg;base64,"));
  assert.equal(Object.hasOwn(question, "correctChoiceId"), false);
  assert.equal(Object.hasOwn(question, "explanation"), false);
  assert.equal(Object.hasOwn(question, "sourceIds"), false);
  const competition = new CompetitionService(
    mock,
    quizzes,
    sessions,
    new InMemoryAIChallengeCache(),
  );
  await assert.rejects(
    competition.challenge({ sessionId: started.sessionId, questionId: question.id }),
    { code: "CONFLICT" },
  );
  const sessionService = new QuizSessionService(quizzes, sessions, new ScoringService(), runtime);
  const submitted = await sessionService.submit({
    sessionId: started.sessionId,
    questionId: question.id,
    choiceId: correctId,
    confidence: 0.9,
  });
  assert.equal(submitted.reveal.sourceCitations[0]?.url, "https://science.nasa.gov/resource/the-blue-marble/");
  const result = await competition.challenge({
    sessionId: started.sessionId,
    questionId: question.id,
  });
  assert.equal(result.isCorrect, true);
  assert.equal(result.humanScore, 1);
  assert.equal(result.aiScore, 1);
  assert.equal(result.result, "tie");
});
