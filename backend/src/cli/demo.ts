import type { AIGenerationResult } from "../types/ai.js";
import type {
  AIProvider,
  ImageAnalysisRequest,
  StructuredGenerationRequest,
  TextGenerationRequest,
} from "../providers/ai-provider.js";
import { MockWebProvider } from "../providers/mock/mock-web-provider.js";
import { createBackendApplication } from "../application/create-application.js";
import { readConfig } from "../config/env.js";

class DemoAI implements AIProvider {
  async generateText(_request: TextGenerationRequest): Promise<AIGenerationResult<string>> {
    return this.result("Demo educational explanation");
  }

  async analyzeImage(_request: ImageAnalysisRequest): Promise<AIGenerationResult<string>> {
    return this.result("Demo image analysis");
  }

  async generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<AIGenerationResult<T>> {
    let prompt: Record<string, unknown> = {};
    try {
      prompt = JSON.parse(request.prompt) as Record<string, unknown>;
    } catch {
      // Some provider operations intentionally accept plain-text prompts.
    }
    let value: unknown;
    if (request.schemaName === "AI literacy quiz") {
      value = {
        title: "Demo Verification Quiz",
        description: "A deterministic offline workflow demonstration.",
        questions: [{
          prompt: "What is the strongest next step for an unsupported online claim?",
          kind: "single_choice",
          choices: ["Share it", "Find primary and independent sources", "Trust its confidence"],
          correctChoiceIndex: 1,
          explanation: "Triangulating reliable sources provides evidence and context.",
          topic: "verification",
          difficulty: "beginner",
          category: "verification_strategy",
          sourceIds: ["demo-source"],
          authorshipBasis: "not_applicable",
          provenanceNotes: "Team-created demo using a mock source.",
        }],
      };
    } else if (request.schemaName === "AI competition answer") {
      const choices = prompt.choices as { id: string }[];
      value = {
        selectedChoiceId: choices[1]?.id,
        confidence: 0.85,
        explanation: "Independent evidence is more reliable than repetition.",
      };
    } else if (request.schemaName === "evidence research plan") {
      value = { centralClaim: request.prompt, queries: [request.prompt] };
    } else if (request.schemaName === "evidence assessment") {
      const sources = prompt.sources as { id: string; text: string }[];
      value = {
        verdict: "supported",
        confidence: 0.8,
        reasoning: "The supplied demo source explicitly supports the claim.",
        evidence: [{
          sourceId: sources[0]?.id,
          excerpt: "Verification should use primary and independent sources.",
          supportsClaim: true,
        }],
        howToVerify: ["Open the source URL and inspect its original context."],
      };
    } else {
      value = {
        summary: "You applied evidence-based verification successfully.",
        strengths: ["Verification strategy"],
        growthAreas: [],
        recommendations: [],
      };
    }
    return this.result(request.schema.parse(value));
  }

  private result<T>(value: T): AIGenerationResult<T> {
    return { value, model: "offline-demo", metadata: { provider: "mock" } };
  }
}

async function main(): Promise<void> {
  const source = {
    id: "demo-source",
    title: "Demo source",
    url: "https://example.edu/verification",
    excerpt: "Verification should use primary and independent sources.",
    content: "Verification should use primary and independent sources.",
    retrievedAt: "2026-01-15T12:00:00.000Z",
  };
  const app = createBackendApplication(readConfig({ NODE_ENV: "test" }), {
    ai: new DemoAI(),
    web: new MockWebProvider({ sources: [source] }),
  });
  const quiz = await app.generateQuiz({
    topic: "online verification",
    difficulty: "beginner",
    questionCount: 1,
    targetAudience: "hackathon demo users",
    categories: ["verification_strategy"],
  });
  const started = await app.startQuiz({ quizId: quiz.id, learnerId: "demo-learner" });
  const question = started.quiz.questions[0];
  if (question === undefined || question.choices[1] === undefined) throw new Error("Demo quiz invalid");
  const submission = await app.submitAnswer({
    sessionId: started.sessionId,
    questionId: question.id,
    choiceId: question.choices[1].id,
    confidence: 0.9,
  });
  const challenge = await app.challengeAI({
    sessionId: started.sessionId,
    questionId: question.id,
  });
  const evidence = await app.researchEvidence({
    statement: "Verification should use primary and independent sources.",
  });
  const results = await app.getQuizResults({ sessionId: started.sessionId });
  const feedback = await app.getFeedback({ sessionId: started.sessionId });
  console.log(JSON.stringify({ quiz, submission, challenge, evidence, results, feedback }, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
