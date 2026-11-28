import { AppError } from "../../errors/app-error.js";
import type { ResultRepository } from "../../repositories/interfaces.js";
import type {
  CategoryPerformance,
  Quiz,
  QuizResult,
  QuizSession,
} from "../../types/quiz.js";

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export class ScoringService {
  constructor(private readonly results?: ResultRepository) {}

  gradeAnswer(quiz: Quiz, questionId: string, choiceId: string): boolean {
    const question = quiz.questions.find((item) => item.id === questionId);
    if (question === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Question not found", statusCode: 404 });
    }
    if (!question.choices.some((choice) => choice.id === choiceId)) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Choice does not belong to the question",
        statusCode: 400,
      });
    }
    return question.correctChoiceId === choiceId;
  }

  async calculate(quiz: Quiz, session: QuizSession): Promise<QuizResult> {
    const categories = new Map<string, { correct: number; total: number }>();
    let correct = 0;
    const calibration: number[] = [];
    for (const answer of session.answers) {
      const question = quiz.questions.find((item) => item.id === answer.questionId);
      if (question === undefined) continue;
      const isCorrect = answer.choiceId !== undefined
        ? this.gradeAnswer(quiz, answer.questionId, answer.choiceId)
        : false;
      if (isCorrect) correct += 1;
      const category = categories.get(question.category) ?? { correct: 0, total: 0 };
      category.total += 1;
      if (isCorrect) category.correct += 1;
      categories.set(question.category, category);
      if (answer.confidence !== undefined) {
        calibration.push((answer.confidence - (isCorrect ? 1 : 0)) ** 2);
      }
    }
    const byCategory: CategoryPerformance[] = [...categories.entries()].map(
      ([category, value]) => ({
        category: category as CategoryPerformance["category"],
        correct: value.correct,
        total: value.total,
        percentage: round((value.correct / value.total) * 100),
      }),
    );
    const result: QuizResult = {
      sessionId: session.id,
      quizId: quiz.id,
      correct,
      total: quiz.questions.length,
      percentage: round((correct / quiz.questions.length) * 100),
      ...(calibration.length > 0
        ? {
            confidenceCalibration: round(
              (1 - calibration.reduce((sum, value) => sum + value, 0) / calibration.length) *
                100,
            ),
          }
        : {}),
      byCategory,
      completed: session.answers.length === quiz.questions.length,
    };
    await this.results?.saveQuizResult(result);
    return result;
  }
}
