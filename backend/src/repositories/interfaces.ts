import type { AIChallengeAnswer } from "../types/competition.js";
import type { PersonalizedFeedback } from "../types/feedback.js";
import type { QuizResult, QuizSession, StoredQuiz } from "../types/quiz.js";
import type { PublishedClassroom } from "../types/integration.js";

export interface QuizRepository {
  save(quiz: StoredQuiz): Promise<void>;
  getById(id: string): Promise<StoredQuiz | undefined>;
}

export interface QuizSessionRepository {
  save(session: QuizSession): Promise<void>;
  getById(id: string): Promise<QuizSession | undefined>;
}

export interface ResultRepository {
  saveQuizResult(result: QuizResult): Promise<void>;
  getQuizResult(sessionId: string): Promise<QuizResult | undefined>;
  saveFeedback(feedback: PersonalizedFeedback, sessionId: string): Promise<void>;
  getFeedback(sessionId: string): Promise<PersonalizedFeedback | undefined>;
}

export interface AIChallengeCache {
  get(key: string): Promise<AIChallengeAnswer | undefined>;
  set(key: string, value: AIChallengeAnswer): Promise<void>;
}

export interface ClassroomRepository {
  save(room: PublishedClassroom): Promise<void>;
  getByCode(code: string): Promise<PublishedClassroom | undefined>;
}
