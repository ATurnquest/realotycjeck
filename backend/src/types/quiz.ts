import type { EntityId, IsoDateTime } from "./common.js";
import type { EvidenceSource } from "./web.js";
import type { ImageLesson } from "../services/quiz/image-lesson.js";

export type QuizDifficulty = "beginner" | "intermediate" | "advanced";
export type QuizQuestionKind = "single_choice" | "true_false";
export type QuizQuestionCategory =
  | "image_detection"
  | "text_detection"
  | "fact_checking"
  | "verification_strategy";

export interface QuizChoice {
  readonly id: EntityId;
  readonly text: string;
}

export interface QuizQuestion {
  readonly id: EntityId;
  readonly kind: QuizQuestionKind;
  readonly prompt: string;
  readonly choices: readonly QuizChoice[];
  readonly correctChoiceId: EntityId;
  readonly explanation: string;
  readonly topic: string;
  readonly difficulty: QuizDifficulty;
  readonly category: QuizQuestionCategory;
  readonly imageUrl?: string;
  readonly visualLesson?: ImageLesson;
  readonly sourceIds?: readonly EntityId[];
}

export interface Quiz {
  readonly id: EntityId;
  readonly title: string;
  readonly description: string;
  readonly questions: readonly QuizQuestion[];
  readonly createdAt: IsoDateTime;
  readonly version: number;
}

export interface QuizSubmission {
  readonly quizId: EntityId;
  readonly answers: readonly {
    readonly questionId: EntityId;
    readonly choiceId: EntityId;
    readonly confidence?: number;
  }[];
}

/** Safe for browsers: answer keys, explanations, and provenance are omitted. */
export interface StudentQuizQuestion {
  readonly id: EntityId;
  readonly kind: QuizQuestionKind;
  readonly prompt: string;
  readonly choices: readonly QuizChoice[];
  readonly topic: string;
  readonly difficulty: QuizDifficulty;
  readonly category: QuizQuestionCategory;
  readonly imageUrl?: string;
}

export interface StudentQuiz {
  readonly id: EntityId;
  readonly title: string;
  readonly description: string;
  readonly questions: readonly StudentQuizQuestion[];
  readonly createdAt: IsoDateTime;
  readonly version: number;
}

export interface QuizGenerationRequest {
  readonly topic: string;
  readonly difficulty: QuizDifficulty;
  readonly questionCount: number;
  readonly targetAudience: string;
  readonly categories: readonly QuizQuestionCategory[];
}

export interface QuestionProvenance {
  readonly questionId: EntityId;
  readonly sourceIds: readonly EntityId[];
  readonly authorshipBasis:
    | "team_created"
    | "documented_human"
    | "documented_ai"
    | "not_applicable";
  readonly notes: string;
}

export interface StoredQuiz {
  readonly quiz: Quiz;
  readonly provenance: readonly QuestionProvenance[];
  readonly sources: readonly EvidenceSource[];
}

export interface SubmittedAnswer {
  readonly questionId: EntityId;
  readonly choiceId?: EntityId;
  readonly abstained?: boolean;
  readonly confidence?: number;
  readonly submittedAt: IsoDateTime;
}

export interface AnswerReveal {
  readonly correctChoiceId: EntityId;
  readonly explanation: string;
  readonly visualLesson?: ImageLesson;
  readonly sourceCitations: readonly Omit<EvidenceSource, "content">[];
}

export interface QuizSession {
  readonly id: EntityId;
  readonly quizId: EntityId;
  readonly learnerId?: EntityId;
  readonly startedAt: IsoDateTime;
  readonly answers: readonly SubmittedAnswer[];
}

export interface AnswerSubmissionResult {
  readonly sessionId: EntityId;
  readonly questionId: EntityId;
  readonly accepted: true;
  readonly isCorrect: boolean;
  readonly answeredCount: number;
  readonly totalQuestions: number;
  readonly reveal: AnswerReveal;
}

export interface CategoryPerformance {
  readonly category: QuizQuestionCategory;
  readonly correct: number;
  readonly total: number;
  readonly percentage: number;
}

export interface QuizResult {
  readonly sessionId: EntityId;
  readonly quizId: EntityId;
  readonly correct: number;
  readonly total: number;
  readonly percentage: number;
  readonly confidenceCalibration?: number;
  readonly byCategory: readonly CategoryPerformance[];
  readonly completed: boolean;
}
