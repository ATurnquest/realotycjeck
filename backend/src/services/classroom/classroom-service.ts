import { randomBytes } from "node:crypto";

import type { BackendApplication } from "../../application/backend-application.js";
import type { ClassroomRepository } from "../../repositories/interfaces.js";
import type { PublishedClassroom, PublicClassroom } from "../../types/integration.js";
import type { QuizGenerationRequest } from "../../types/quiz.js";
import type { RuntimeContext } from "../../utils/ids.js";
import { systemRuntime } from "../../utils/ids.js";
import { AppError } from "../../errors/app-error.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export class ClassroomService {
  readonly #runtime: RuntimeContext;

  constructor(
    private readonly application: BackendApplication,
    private readonly classrooms: ClassroomRepository,
    runtime?: RuntimeContext,
  ) {
    this.#runtime = runtime ?? systemRuntime;
  }

  async publish(request: QuizGenerationRequest & { educatorId: string }) {
    const quiz = await this.application.generateQuiz(request);
    const code = await this.#uniqueCode();
    const room: PublishedClassroom = {
      code,
      quizId: quiz.id,
      educatorId: request.educatorId,
      topic: request.topic,
      difficulty: request.difficulty,
      questionCount: quiz.questions.length,
      createdAt: this.#runtime.now().toISOString(),
    };
    await this.classrooms.save(room);
    return { room: this.#publicRoom(room), quiz };
  }

  async join(request: { code: string; learnerId?: string }) {
    const room = await this.classrooms.getByCode(request.code.toUpperCase());
    if (room === undefined) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Classroom code was not found",
        statusCode: 404,
      });
    }
    const session = await this.application.startQuiz({
      quizId: room.quizId,
      ...(request.learnerId !== undefined ? { learnerId: request.learnerId } : {}),
    });
    return { room: this.#publicRoom(room), ...session };
  }

  async createBattle(request: QuizGenerationRequest & { learnerId?: string }) {
    this.application.requireCompetition();
    const quiz = await this.application.generateQuiz(request);
    return this.application.startQuiz({
      quizId: quiz.id,
      ...(request.learnerId !== undefined ? { learnerId: request.learnerId } : {}),
    });
  }

  async #uniqueCode(): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const bytes = randomBytes(6);
      const code = [...bytes]
        .map((value) => CODE_ALPHABET[value % CODE_ALPHABET.length])
        .join("");
      if (await this.classrooms.getByCode(code) === undefined) return code;
    }
    throw new AppError({
      code: "CONFLICT",
      message: "Could not allocate a classroom code",
      statusCode: 503,
    });
  }

  #publicRoom(room: PublishedClassroom): PublicClassroom {
    const { educatorId: _educatorId, ...publicRoom } = room;
    return publicRoom;
  }
}
