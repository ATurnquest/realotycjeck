import { AppError } from "../../errors/app-error.js";
import type {
  QuizRepository,
  QuizSessionRepository,
} from "../../repositories/interfaces.js";
import type {
  AnswerSubmissionResult,
  QuizSession,
  StudentQuiz,
} from "../../types/quiz.js";
import type { RuntimeContext } from "../../utils/ids.js";
import { systemRuntime } from "../../utils/ids.js";
import { ScoringService } from "../scoring/scoring-service.js";
import { toStudentQuiz } from "./quiz-mapper.js";

export class QuizSessionService {
  readonly #runtime: RuntimeContext;

  constructor(
    private readonly quizzes: QuizRepository,
    private readonly sessions: QuizSessionRepository,
    private readonly scoring: ScoringService,
    runtime?: RuntimeContext,
  ) {
    this.#runtime = runtime ?? systemRuntime;
  }

  async start(request: {
    quizId: string;
    learnerId?: string;
  }): Promise<{ sessionId: string; quiz: StudentQuiz }> {
    const stored = await this.quizzes.getById(request.quizId);
    if (stored === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz not found", statusCode: 404 });
    }
    const session: QuizSession = {
      id: this.#runtime.id(),
      quizId: request.quizId,
      ...(request.learnerId !== undefined ? { learnerId: request.learnerId } : {}),
      startedAt: this.#runtime.now().toISOString(),
      answers: [],
    };
    await this.sessions.save(session);
    return { sessionId: session.id, quiz: toStudentQuiz(stored.quiz) };
  }

  async submit(request: {
    sessionId: string;
    questionId: string;
    choiceId?: string;
    abstained?: boolean;
    confidence?: number;
  }): Promise<AnswerSubmissionResult> {
    const session = await this.requireSession(request.sessionId);
    const stored = await this.requireQuiz(session.quizId);
    if (session.answers.some((answer) => answer.questionId === request.questionId)) {
      throw new AppError({
        code: "CONFLICT",
        message: "This question has already been answered",
        statusCode: 409,
      });
    }
    if (
      request.confidence !== undefined &&
      (!Number.isFinite(request.confidence) || request.confidence < 0 || request.confidence > 1)
    ) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Confidence must be between 0 and 1",
        statusCode: 400,
      });
    }
    if ((request.choiceId === undefined) === (request.abstained !== true)) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Submit exactly one choice or explicitly abstain",
        statusCode: 400,
      });
    }
    const question = stored.quiz.questions.find((item) => item.id === request.questionId);
    if (question === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Question not found", statusCode: 404 });
    }
    const isCorrect = request.choiceId === undefined
      ? false
      : this.scoring.gradeAnswer(stored.quiz, request.questionId, request.choiceId);
    const updated: QuizSession = {
      ...session,
      answers: [
        ...session.answers,
        {
          questionId: request.questionId,
          ...(request.choiceId !== undefined ? { choiceId: request.choiceId } : {}),
          ...(request.abstained === true ? { abstained: true } : {}),
          ...(request.confidence !== undefined ? { confidence: request.confidence } : {}),
          submittedAt: this.#runtime.now().toISOString(),
        },
      ],
    };
    await this.sessions.save(updated);
    return {
      sessionId: session.id,
      questionId: request.questionId,
      accepted: true,
      isCorrect,
      answeredCount: updated.answers.length,
      totalQuestions: stored.quiz.questions.length,
      reveal: {
        correctChoiceId: question.correctChoiceId,
        explanation: question.explanation,
        ...(question.visualLesson ? { visualLesson: question.visualLesson } : {}),
        sourceCitations: stored.sources
          .filter((source) => question.sourceIds?.includes(source.id))
          .map(({ content: _content, ...source }) => source),
      },
    };
  }

  async result(sessionId: string) {
    const session = await this.requireSession(sessionId);
    const stored = await this.requireQuiz(session.quizId);
    return this.scoring.calculate(stored.quiz, session);
  }

  async requireSession(id: string): Promise<QuizSession> {
    const session = await this.sessions.getById(id);
    if (session === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz session not found", statusCode: 404 });
    }
    return session;
  }

  private async requireQuiz(id: string) {
    const stored = await this.quizzes.getById(id);
    if (stored === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz not found", statusCode: 404 });
    }
    return stored;
  }
}
