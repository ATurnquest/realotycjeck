import type { AIChallengeAnswer } from "../types/competition.js";
import type { PersonalizedFeedback } from "../types/feedback.js";
import type { QuizResult, QuizSession, StoredQuiz } from "../types/quiz.js";
import type { PublishedClassroom } from "../types/integration.js";
import type {
  AIChallengeCache,
  QuizRepository,
  QuizSessionRepository,
  ResultRepository,
  ClassroomRepository,
} from "./interfaces.js";

function clone<T>(value: T): T {
  return structuredClone(value);
}

export class InMemoryClassroomRepository implements ClassroomRepository {
  readonly #items = new Map<string, PublishedClassroom>();

  async save(room: PublishedClassroom): Promise<void> {
    this.#items.set(room.code, clone(room));
  }

  async getByCode(code: string): Promise<PublishedClassroom | undefined> {
    const item = this.#items.get(code);
    return item === undefined ? undefined : clone(item);
  }
}

export class InMemoryQuizRepository implements QuizRepository {
  readonly #items = new Map<string, StoredQuiz>();

  async save(item: StoredQuiz): Promise<void> {
    this.#items.set(item.quiz.id, clone(item));
  }

  async getById(id: string): Promise<StoredQuiz | undefined> {
    const item = this.#items.get(id);
    return item === undefined ? undefined : clone(item);
  }
}

export class InMemoryQuizSessionRepository implements QuizSessionRepository {
  readonly #items = new Map<string, QuizSession>();

  async save(item: QuizSession): Promise<void> {
    this.#items.set(item.id, clone(item));
  }

  async getById(id: string): Promise<QuizSession | undefined> {
    const item = this.#items.get(id);
    return item === undefined ? undefined : clone(item);
  }
}

export class InMemoryResultRepository implements ResultRepository {
  readonly #results = new Map<string, QuizResult>();
  readonly #feedback = new Map<string, PersonalizedFeedback>();

  async saveQuizResult(result: QuizResult): Promise<void> {
    this.#results.set(result.sessionId, clone(result));
  }

  async getQuizResult(sessionId: string): Promise<QuizResult | undefined> {
    const item = this.#results.get(sessionId);
    return item === undefined ? undefined : clone(item);
  }

  async saveFeedback(feedback: PersonalizedFeedback, sessionId: string): Promise<void> {
    this.#feedback.set(sessionId, clone(feedback));
  }

  async getFeedback(sessionId: string): Promise<PersonalizedFeedback | undefined> {
    const item = this.#feedback.get(sessionId);
    return item === undefined ? undefined : clone(item);
  }
}

export class InMemoryAIChallengeCache implements AIChallengeCache {
  readonly #items = new Map<string, AIChallengeAnswer>();

  async get(key: string): Promise<AIChallengeAnswer | undefined> {
    const item = this.#items.get(key);
    return item === undefined ? undefined : clone(item);
  }

  async set(key: string, value: AIChallengeAnswer): Promise<void> {
    this.#items.set(key, clone(value));
  }
}
