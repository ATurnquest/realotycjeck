import type { AIChallengeResult } from "./competition.js";
import type { FactCheckResult } from "./fact-check.js";
import type { PersonalizedFeedback } from "./feedback.js";
import type {
  AnswerSubmissionResult,
  QuizGenerationRequest,
  QuizResult,
  StudentQuiz,
} from "./quiz.js";

export interface BackendContract {
  generateQuiz(request: QuizGenerationRequest): Promise<StudentQuiz>;
  getQuiz(quizId: string): Promise<StudentQuiz>;
  startQuiz(request: {
    quizId: string;
    learnerId?: string;
  }): Promise<{ sessionId: string; quiz: StudentQuiz }>;
  submitAnswer(request: {
    sessionId: string;
    questionId: string;
    choiceId?: string;
    abstained?: boolean;
    confidence?: number;
  }): Promise<AnswerSubmissionResult>;
  challengeAI(request: {
    sessionId: string;
    questionId: string;
  }): Promise<AIChallengeResult>;
  researchEvidence(request: { statement: string }): Promise<FactCheckResult>;
  getQuizResults(request: { sessionId: string }): Promise<QuizResult>;
  getFeedback(request: {
    sessionId: string;
    learnerId?: string;
  }): Promise<PersonalizedFeedback>;
}
