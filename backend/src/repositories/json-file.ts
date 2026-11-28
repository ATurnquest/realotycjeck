import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { AIChallengeAnswer } from "../types/competition.js";
import type { PersonalizedFeedback } from "../types/feedback.js";
import type { PublishedClassroom } from "../types/integration.js";
import type { QuizResult, QuizSession, StoredQuiz } from "../types/quiz.js";
import type {
  AIChallengeCache,
  ClassroomRepository,
  QuizRepository,
  QuizSessionRepository,
  ResultRepository,
} from "./interfaces.js";

interface PersistentState {
  quizzes: Record<string, StoredQuiz>;
  sessions: Record<string, QuizSession>;
  results: Record<string, QuizResult>;
  feedback: Record<string, PersonalizedFeedback>;
  challengeCache: Record<string, AIChallengeAnswer>;
  classrooms: Record<string, PublishedClassroom>;
}

const EMPTY_STATE: PersistentState = {
  quizzes: {},
  sessions: {},
  results: {},
  feedback: {},
  challengeCache: {},
  classrooms: {},
};

function clone<T>(value: T): T {
  return structuredClone(value);
}

class JsonFileStore {
  readonly #path: string;
  #state: PersistentState | undefined;
  #writes: Promise<void> = Promise.resolve();

  constructor(path: string) {
    this.#path = path;
  }

  async read<T>(select: (state: PersistentState) => T): Promise<T> {
    await this.#load();
    return clone(select(this.#state as PersistentState));
  }

  async update(change: (state: PersistentState) => void): Promise<void> {
    this.#writes = this.#writes.then(async () => {
      await this.#load();
      change(this.#state as PersistentState);
      await mkdir(dirname(this.#path), { recursive: true });
      await writeFile(this.#path, JSON.stringify(this.#state, null, 2), {
        encoding: "utf8",
        mode: 0o600,
      });
    });
    return this.#writes;
  }

  async #load(): Promise<void> {
    if (this.#state !== undefined) return;
    try {
      const parsed = JSON.parse(await readFile(this.#path, "utf8")) as Partial<PersistentState>;
      this.#state = {
        quizzes: parsed.quizzes ?? {},
        sessions: parsed.sessions ?? {},
        results: parsed.results ?? {},
        feedback: parsed.feedback ?? {},
        challengeCache: parsed.challengeCache ?? {},
        classrooms: parsed.classrooms ?? {},
      };
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;
      if (code !== "ENOENT") throw error;
      this.#state = clone(EMPTY_STATE);
    }
  }
}

/** Single-process durable repositories for the Docker deployment and local integration tests. */
export class JsonFileRepositories
  implements ResultRepository, AIChallengeCache {
  readonly #store: JsonFileStore;

  constructor(path: string) {
    this.#store = new JsonFileStore(path);
  }

  saveQuiz(item: StoredQuiz): Promise<void> {
    return this.#store.update((state) => { state.quizzes[item.quiz.id] = clone(item); });
  }

  getQuiz(id: string): Promise<StoredQuiz | undefined> {
    return this.#store.read((state) => state.quizzes[id]);
  }

  saveSession(item: QuizSession): Promise<void> {
    return this.#store.update((state) => { state.sessions[item.id] = clone(item); });
  }

  getSession(id: string): Promise<QuizSession | undefined> {
    return this.#store.read((state) => state.sessions[id]);
  }

  saveQuizResult(result: QuizResult): Promise<void> {
    return this.#store.update((state) => { state.results[result.sessionId] = clone(result); });
  }

  getQuizResult(sessionId: string): Promise<QuizResult | undefined> {
    return this.#store.read((state) => state.results[sessionId]);
  }

  saveFeedback(feedback: PersonalizedFeedback, sessionId: string): Promise<void> {
    return this.#store.update((state) => { state.feedback[sessionId] = clone(feedback); });
  }

  getFeedback(sessionId: string): Promise<PersonalizedFeedback | undefined> {
    return this.#store.read((state) => state.feedback[sessionId]);
  }

  get(key: string): Promise<AIChallengeAnswer | undefined> {
    return this.#store.read((state) => state.challengeCache[key]);
  }

  set(key: string, value: AIChallengeAnswer): Promise<void> {
    return this.#store.update((state) => { state.challengeCache[key] = clone(value); });
  }

  saveClassroom(room: PublishedClassroom): Promise<void> {
    return this.#store.update((state) => { state.classrooms[room.code] = clone(room); });
  }

  getClassroom(code: string): Promise<PublishedClassroom | undefined> {
    return this.#store.read((state) => state.classrooms[code]);
  }
}

export class JsonQuizRepository implements QuizRepository {
  constructor(private readonly repositories: JsonFileRepositories) {}
  save(item: StoredQuiz) { return this.repositories.saveQuiz(item); }
  getById(id: string) { return this.repositories.getQuiz(id); }
}

export class JsonSessionRepository implements QuizSessionRepository {
  constructor(private readonly repositories: JsonFileRepositories) {}
  save(item: QuizSession) { return this.repositories.saveSession(item); }
  getById(id: string) { return this.repositories.getSession(id); }
}

export class JsonClassroomRepository implements ClassroomRepository {
  constructor(private readonly repositories: JsonFileRepositories) {}
  save(room: PublishedClassroom) { return this.repositories.saveClassroom(room); }
  getByCode(code: string) { return this.repositories.getClassroom(code); }
}
