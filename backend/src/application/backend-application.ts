import { AppError } from "../errors/app-error.js";
import type { QuizRepository } from "../repositories/interfaces.js";
import type {
  BackendContract,
  QuizGenerationRequest,
  StudentQuiz,
} from "../types/index.js";
import { CompetitionService } from "../services/competition/competition-service.js";
import { EvidenceService } from "../services/evidence/evidence-service.js";
import { FeedbackService } from "../services/feedback/feedback-service.js";
import { QuizGeneratorService } from "../services/quiz/quiz-generator.js";
import { QuizSessionService } from "../services/quiz/quiz-session-service.js";
import { toStudentQuiz } from "../services/quiz/quiz-mapper.js";

export class BackendApplication implements BackendContract {
  constructor(
    private readonly quizGenerator: QuizGeneratorService,
    private readonly quizSessions: QuizSessionService,
    private readonly evidence: EvidenceService,
    private readonly feedback: FeedbackService,
    private readonly quizzes: QuizRepository,
    private readonly competition?: CompetitionService,
  ) {}

  generateQuiz(request: QuizGenerationRequest): Promise<StudentQuiz> {
    return this.quizGenerator.generate(request);
  }

  getQuiz(quizId: string): Promise<StudentQuiz> {
    return this.quizGenerator.get(quizId);
  }

  startQuiz(request: { quizId: string; learnerId?: string }) {
    return this.quizSessions.start(request);
  }

  submitAnswer(request: {
    sessionId: string;
    questionId: string;
    choiceId?: string;
    abstained?: boolean;
    confidence?: number;
  }) {
    return this.quizSessions.submit(request);
  }

  requireCompetition() {
    if (this.competition === undefined) {
      throw new AppError({
        code: "CONFIGURATION_ERROR",
        message: "Gemini is required for AI competition",
        statusCode: 503,
      });
    }
    return this.competition;
  }

  challengeAI(request: { sessionId: string; questionId: string }) {
    return this.requireCompetition().challenge(request);
  }

  researchEvidence(request: { statement: string }) {
    return this.evidence.investigate(request.statement);
  }

  getQuizResults(request: { sessionId: string }) {
    return this.quizSessions.result(request.sessionId);
  }

  getFeedback(request: { sessionId: string; learnerId?: string }) {
    return this.feedback.get(request);
  }

  /** Server-only helper for integration adapters that need private grading data. */
  async getStoredQuiz(quizId: string) {
    const quiz = await this.quizzes.getById(quizId);
    if (quiz === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz not found", statusCode: 404 });
    }
    return quiz;
  }

  /** Public projection helper; included to make the security boundary explicit. */
  async getStudentQuiz(quizId: string) {
    const stored = await this.getStoredQuiz(quizId);
    return toStudentQuiz(stored.quiz);
  }
}
