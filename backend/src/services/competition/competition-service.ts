import { createHash } from "node:crypto";

import { AppError } from "../../errors/app-error.js";
import type { AIProvider } from "../../providers/ai-provider.js";
import type {
  AIChallengeCache,
  QuizRepository,
  QuizSessionRepository,
} from "../../repositories/interfaces.js";
import type { AIChallengeAnswer, AIChallengeResult } from "../../types/competition.js";
import { aiChallengeAnswerSchema } from "../../validation/schemas.js";

export class CompetitionService {
  constructor(
    private readonly ai: AIProvider,
    private readonly quizzes: QuizRepository,
    private readonly sessions: QuizSessionRepository,
    private readonly cache: AIChallengeCache,
  ) {}

  async challenge(request: {
    sessionId: string;
    questionId: string;
  }): Promise<AIChallengeResult> {
    const session = await this.sessions.getById(request.sessionId);
    if (session === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz session not found", statusCode: 404 });
    }
    const humanAnswer = session.answers.find((item) => item.questionId === request.questionId);
    if (humanAnswer === undefined) {
      throw new AppError({
        code: "CONFLICT",
        message: "The human must submit an answer before the AI challenge is revealed",
        statusCode: 409,
      });
    }
    const stored = await this.quizzes.getById(session.quizId);
    const question = stored?.quiz.questions.find((item) => item.id === request.questionId);
    if (stored === undefined || question === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Question not found", statusCode: 404 });
    }
    const imageUrl = question.imageUrl;
    const image = imageUrl?.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/u)?.[1];
    if (imageUrl && (!image || image.length > 512_000)) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Gemini could not access the same quiz image",
        statusCode: 422,
      });
    }
    const cacheKey = this.#cacheKey(question.prompt, question.choices, imageUrl);
    let aiAnswer = await this.cache.get(cacheKey);
    const cached = aiAnswer !== undefined;
    if (aiAnswer === undefined) {
      const response = await this.ai.generateStructured({
        schema: aiChallengeAnswerSchema,
        schemaName: "AI competition answer",
        systemInstruction:
          "Answer independently. Select exactly one supplied choice ID. Do not claim access to an answer key.",
        prompt: JSON.stringify({
          question: question.prompt,
          choices: question.choices.map((choice) => ({ id: choice.id, text: choice.text })),
        }),
        ...(image ? { image: { mimeType: "image/jpeg", base64Data: image } } : {}),
        temperature: 0.2,
      });
      aiAnswer = response.value;
      if (!question.choices.some((choice) => choice.id === aiAnswer?.selectedChoiceId)) {
        throw new AppError({
          code: "PROVIDER_RESPONSE_INVALID",
          message: "AI selected a choice that was not provided",
          statusCode: 502,
        });
      }
      await this.cache.set(cacheKey, aiAnswer);
    }
    const humanScore = session.answers.reduce((score, answer) => {
      const item = stored.quiz.questions.find((candidate) => candidate.id === answer.questionId);
      return score + (item?.correctChoiceId === answer.choiceId ? 1 : 0);
    }, 0);
    let aiScore = 0;
    for (const answer of session.answers) {
      const item = stored.quiz.questions.find((candidate) => candidate.id === answer.questionId);
      if (item === undefined) continue;
      const itemAiAnswer = await this.cache.get(this.#cacheKey(item.prompt, item.choices, item.imageUrl));
      if (itemAiAnswer?.selectedChoiceId === item.correctChoiceId) aiScore += 1;
    }
    return {
      ...aiAnswer,
      sessionId: session.id,
      questionId: question.id,
      isCorrect: aiAnswer.selectedChoiceId === question.correctChoiceId,
      humanScore,
      aiScore,
      result: humanScore > aiScore ? "human_wins" : aiScore > humanScore ? "ai_wins" : "tie",
      cached,
    };
  }

  #cacheKey(prompt: string, choices: readonly { id: string; text: string }[], imageUrl?: string): string {
    return createHash("sha256").update(JSON.stringify({ prompt, choices, imageUrl })).digest("hex");
  }
}
