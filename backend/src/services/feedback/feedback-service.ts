import type { AIProvider } from "../../providers/ai-provider.js";
import type {
  QuizRepository,
  QuizSessionRepository,
  ResultRepository,
} from "../../repositories/interfaces.js";
import type { PersonalizedFeedback } from "../../types/feedback.js";
import type { RuntimeContext } from "../../utils/ids.js";
import { systemRuntime } from "../../utils/ids.js";
import { generatedFeedbackSchema } from "../../validation/schemas.js";
import { ScoringService } from "../scoring/scoring-service.js";
import { AppError } from "../../errors/app-error.js";

export class FeedbackService {
  readonly #runtime: RuntimeContext;

  constructor(
    private readonly quizzes: QuizRepository,
    private readonly sessions: QuizSessionRepository,
    private readonly results: ResultRepository,
    private readonly scoring: ScoringService,
    private readonly ai?: AIProvider,
    runtime?: RuntimeContext,
  ) {
    this.#runtime = runtime ?? systemRuntime;
  }

  async get(request: {
    sessionId: string;
    learnerId?: string;
  }): Promise<PersonalizedFeedback> {
    const cached = await this.results.getFeedback(request.sessionId);
    if (cached !== undefined) return cached;
    const session = await this.sessions.getById(request.sessionId);
    const stored = session === undefined ? undefined : await this.quizzes.getById(session.quizId);
    if (session === undefined || stored === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz session not found", statusCode: 404 });
    }
    const result = await this.scoring.calculate(stored.quiz, session);
    const strengths = result.byCategory
      .filter((item) => item.percentage >= 70)
      .map((item) => `Strong performance in ${item.category.replaceAll("_", " ")}`);
    const growthAreas = result.byCategory
      .filter((item) => item.percentage < 70)
      .map((item) => `Practice ${item.category.replaceAll("_", " ")}`);
    let content: Omit<PersonalizedFeedback, "learnerId" | "generatedAt"> = {
      summary: `You answered ${result.correct} of ${result.total} questions correctly.`,
      strengths,
      growthAreas,
      recommendations: growthAreas.map((area) => ({
        topic: area.replace(/^Practice /, ""),
        action: "Review the explanation, then verify a new example using two independent sources.",
        rationale: "Repeated evidence-based practice improves verification habits.",
        priority: "high" as const,
      })),
    };
    if (this.ai !== undefined) {
      try {
        const generated = await this.ai.generateStructured({
          schema: generatedFeedbackSchema,
          schemaName: "personalized educational feedback",
          systemInstruction:
            "Write supportive educational coaching using only the supplied calculated metrics. Do not recalculate scores or infer personal traits.",
          prompt: JSON.stringify({ result, strengths, growthAreas }),
          temperature: 0.3,
        });
        content = generated.value;
      } catch {
        // Deterministic feedback remains available when the provider fails.
      }
    }
    const feedback: PersonalizedFeedback = {
      learnerId: request.learnerId ?? session.learnerId ?? "anonymous",
      ...content,
      generatedAt: this.#runtime.now().toISOString(),
    };
    await this.results.saveFeedback(feedback, session.id);
    return feedback;
  }
}
