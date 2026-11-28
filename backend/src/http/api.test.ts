import assert from "node:assert/strict";
import test from "node:test";

import type {
  AIProvider,
  ImageAnalysisRequest,
  StructuredGenerationRequest,
  TextGenerationRequest,
} from "../providers/ai-provider.js";
import { MockWebProvider } from "../providers/mock/mock-web-provider.js";
import {
  InMemoryAIChallengeCache,
  InMemoryClassroomRepository,
  InMemoryQuizRepository,
  InMemoryQuizSessionRepository,
  InMemoryResultRepository,
} from "../repositories/in-memory.js";
import { ClassroomService } from "../services/classroom/classroom-service.js";
import type { AIGenerationResult } from "../types/ai.js";
import type { RuntimeContext } from "../utils/ids.js";
import { createBackendApplication } from "../application/create-application.js";
import { readConfig } from "../config/env.js";
import { createApiHandler } from "./api.js";

const runtime: RuntimeContext = {
  now: () => new Date("2026-11-28T12:00:00.000Z"),
  id: (() => {
    let counter = 0;
    return () => `id-${++counter}`;
  })(),
};

class WorkflowAI implements AIProvider {
  async generateText(_request: TextGenerationRequest): Promise<AIGenerationResult<string>> {
    return this.result("Educational explanation");
  }

  async analyzeImage(_request: ImageAnalysisRequest): Promise<AIGenerationResult<string>> {
    return this.result("Image explanation");
  }

  async generateStructured<T>(request: StructuredGenerationRequest<T>): Promise<AIGenerationResult<T>> {
    let value: unknown;
    if (request.schemaName === "AI literacy quiz") {
      value = {
        title: "Source-aware verification",
        description: "Practice checking claims against reliable evidence.",
        questions: [{
          prompt: "Which action is the strongest first verification step?",
          kind: "single_choice",
          choices: ["Share immediately", "Check the original source", "Trust the caption"],
          correctChoiceIndex: 1,
          explanation: "The original source provides context needed to assess the claim.",
          topic: "verification",
          difficulty: "beginner",
          category: "verification_strategy",
          sourceIds: [],
          authorshipBasis: "not_applicable",
          provenanceNotes: "Tests a general verification method.",
        }],
      };
    } else if (request.schemaName === "AI competition answer") {
      const parsed = JSON.parse(request.prompt) as { choices: { id: string }[] };
      value = {
        selectedChoiceId: parsed.choices[1]?.id,
        confidence: 0.8,
        explanation: "Checking the original source is the best verification step.",
      };
    } else if (request.schemaName === "personalized educational feedback") {
      value = {
        summary: "You used an evidence-first verification strategy.",
        strengths: ["Source verification"],
        growthAreas: [],
        recommendations: [],
      };
    } else {
      throw new Error(`Unexpected schema: ${request.schemaName}`);
    }
    return this.result(request.schema.parse(value));
  }

  private result<T>(value: T): AIGenerationResult<T> {
    return { value, model: "workflow-test", metadata: { provider: "mock" } };
  }
}

function fixture() {
  const quizzes = new InMemoryQuizRepository();
  const sessions = new InMemoryQuizSessionRepository();
  const results = new InMemoryResultRepository();
  const application = createBackendApplication(readConfig({ WEB_RESEARCH_PROVIDER: "mock" }), {
    ai: new WorkflowAI(),
    web: new MockWebProvider(),
    runtime,
    repositories: {
      quizzes,
      sessions,
      results,
      challengeCache: new InMemoryAIChallengeCache(),
    },
  });
  const classrooms = new ClassroomService(
    application,
    new InMemoryClassroomRepository(),
    runtime,
  );
  return createApiHandler({ application, classrooms, serviceToken: "test-service-token" });
}

test("API rejects missing service authentication", async () => {
  const response = await fixture()({ method: "POST", pathname: "/v1/classrooms", body: {} });
  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    error: { code: "AUTHENTICATION_ERROR", message: "Service authentication failed" },
  });
});

test("classroom workflow keeps answers private and grades on the backend", async () => {
  const handle = fixture();
  const authorization = "Bearer test-service-token";
  const published = await handle({
    method: "POST",
    pathname: "/v1/classrooms",
    authorization,
    body: {
      educatorId: "teacher-1",
      topic: "Verification",
      difficulty: "beginner",
      questionCount: 1,
      targetAudience: "high school students",
      categories: ["verification_strategy"],
    },
  });
  assert.equal(published.status, 201);
  const publishBody = published.body as { room: { code: string }; quiz: { questions: unknown[] } };
  assert.equal(JSON.stringify(publishBody).includes("correctChoiceId"), false);
  assert.equal(JSON.stringify(publishBody).includes("explanation"), false);

  const joined = await handle({
    method: "POST",
    pathname: "/v1/classrooms/join",
    authorization,
    body: { code: publishBody.room.code, learnerId: "student-1" },
  });
  assert.equal(joined.status, 200);
  const joinBody = joined.body as {
    sessionId: string;
    quiz: { questions: { id: string; choices: { id: string }[] }[] };
  };
  const question = joinBody.quiz.questions[0];
  assert.ok(question);

  const submitted = await handle({
    method: "POST",
    pathname: `/v1/sessions/${joinBody.sessionId}/answers`,
    authorization,
    body: { questionId: question.id, choiceId: question.choices[1]?.id, confidence: 0.9 },
  });
  assert.equal(submitted.status, 200);
  assert.equal((submitted.body as { isCorrect: boolean }).isCorrect, true);
  assert.ok((submitted.body as { reveal: { explanation: string } }).reveal.explanation);

  const challenge = await handle({
    method: "POST",
    pathname: `/v1/sessions/${joinBody.sessionId}/challenge`,
    authorization,
    body: { questionId: question.id },
  });
  assert.equal(challenge.status, 200);
  assert.equal((challenge.body as { isCorrect: boolean }).isCorrect, true);

  const result = await handle({
    method: "GET",
    pathname: `/v1/sessions/${joinBody.sessionId}/results`,
    authorization,
  });
  assert.equal(result.status, 200);
  assert.equal((result.body as { percentage: number }).percentage, 100);

  const feedback = await handle({
    method: "GET",
    pathname: `/v1/sessions/${joinBody.sessionId}/feedback`,
    authorization,
    searchParams: new URLSearchParams({ learnerId: "student-1" }),
  });
  assert.equal(feedback.status, 200);
  assert.equal((feedback.body as { learnerId: string }).learnerId, "student-1");
});
