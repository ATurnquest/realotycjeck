import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { AppError } from "../../errors/app-error.js";
import type { AIProvider } from "../../providers/ai-provider.js";
import type { WebResearchProvider } from "../../providers/web-research-provider.js";
import type { QuizRepository } from "../../repositories/interfaces.js";
import type { RuntimeContext } from "../../utils/ids.js";
import { systemRuntime } from "../../utils/ids.js";
import {
  generatedQuizSchema,
  quizGenerationRequestSchema,
  type GeneratedQuiz,
} from "../../validation/schemas.js";
import type {
  Quiz,
  QuizGenerationRequest,
  QuizQuestion,
  QuestionProvenance,
  StoredQuiz,
  StudentQuiz,
} from "../../types/quiz.js";
import type { EvidenceSource } from "../../types/web.js";
import { CURATED_AI_LITERACY_QUIZ } from "./curated-quiz.js";
import { toStudentQuiz } from "./quiz-mapper.js";
import { readImageLessons, matchingImageLesson, type ImageLesson } from "./image-lesson.js";

type MaterializableQuiz = Omit<GeneratedQuiz, "questions"> & {
  questions: readonly (GeneratedQuiz["questions"][number] & { imageUrl?: string; visualLesson?: ImageLesson })[];
};

const imageAssets = new URL("../../../assets/", import.meta.url);
const documentedImages = z.array(z.object({
  file: z.string().regex(/^scene-\d+\.jpg$/u),
  verdict: z.enum(["human", "ai"]),
  title: z.string(),
  url: z.url().nullish(),
  verifiedByTeam: z.boolean().optional(),
  explanation: z.string().min(1),
}).refine((image) => Boolean(image.url) || image.verifiedByTeam === true, {
  message: "Each image needs a source URL or explicit team verification",
})).parse(JSON.parse(readFileSync(new URL("image-provenance.json", imageAssets), "utf8")));

export interface QuizGeneratorOptions {
  readonly ai?: AIProvider;
  readonly web?: WebResearchProvider;
  readonly repository: QuizRepository;
  readonly runtime?: RuntimeContext;
  readonly onProviderError?: (operation: string, error: unknown) => void;
}

export class QuizGeneratorService {
  readonly #ai: AIProvider | undefined;
  readonly #web: WebResearchProvider | undefined;
  readonly #repository: QuizRepository;
  readonly #runtime: RuntimeContext;
  readonly #onProviderError: ((operation: string, error: unknown) => void) | undefined;

  constructor(options: QuizGeneratorOptions) {
    this.#ai = options.ai;
    this.#web = options.web;
    this.#repository = options.repository;
    this.#runtime = options.runtime ?? systemRuntime;
    this.#onProviderError = options.onProviderError;
  }

  async generate(request: QuizGenerationRequest): Promise<StudentQuiz> {
    const input = quizGenerationRequestSchema.parse(request);
    const images = input.categories.includes("image_detection")
      ? [...documentedImages].map((image) => ({ image, order: randomInt(1_000_000) })).sort((a, b) => a.order - b.order).slice(0, input.questionCount).map(({ image }) => image)
      : [];
    // A source-free team attestation is disclosed in the answer explanation.
    const textCategories = input.categories.filter((category) => category !== "image_detection");
    const textInput = quizGenerationRequestSchema.parse({
      ...input,
      categories: textCategories.length ? textCategories : ["verification_strategy"],
      questionCount: Math.max(1, input.questionCount - images.length),
    });
    const needsText = input.questionCount > images.length;
    const sources = needsText ? await this.#research(input.topic) : [];
    let draft: GeneratedQuiz;
    if (!needsText) {
      draft = { title: input.topic, description: "Compare documented image origins.", questions: [] };
    } else if (this.#ai === undefined) {
      draft = this.#fallback(textInput);
    } else {
      try {
        const response = await this.#ai.generateStructured({
          schema: generatedQuizSchema,
          schemaName: "AI literacy quiz",
          prompt: this.#prompt(textInput, sources),
          systemInstruction:
            "You create evidence-conscious AI literacy assessments. Never infer authorship from style or detector predictions. Use only supplied source IDs and do not invent URLs.",
          temperature: 0.3,
        });
        draft = response.value;
        this.#validateDraft(draft, textInput, sources);
      } catch (error) {
        this.#onProviderError?.("quiz.generate", error);
        draft = this.#fallback(textInput);
      }
    }

    const fetchedAt = this.#runtime.now().toISOString();
    const imageSourceIds = images.map((image) => image.url ? this.#runtime.id() : undefined);
    const imageSources: EvidenceSource[] = images.flatMap((image, index) => {
      const id = imageSourceIds[index];
      return image.url && id ? [{
        id,
        url: image.url,
        title: image.title,
        excerpt: image.explanation,
        retrievedAt: fetchedAt,
      }] : [];
    });
    const lessons = readImageLessons();
    const imageQuestions = images.map((image, index) => {
      const bytes = readFileSync(new URL(image.file, imageAssets));
      const visualLesson = matchingImageLesson(lessons, image.file, image.verdict, bytes);
      const authenticFirst = randomInt(2) === 0;
      return {
        kind: "single_choice" as const,
        prompt: "How was this image made?",
        choices: authenticFirst ? ["Authentic", "AI-generated"] : ["AI-generated", "Authentic"],
        correctChoiceIndex: (image.verdict === "human") === authenticFirst ? 0 : 1,
        explanation: image.url ? image.explanation : `${image.explanation} Origin attested by the RealityCheck team; no public source link supplied.`,
        topic: "Image provenance",
        difficulty: input.difficulty,
        category: "image_detection" as const,
        authorshipBasis: image.verdict === "human" ? "documented_human" as const : "documented_ai" as const,
        provenanceNotes: image.explanation,
        sourceIds: imageSourceIds.slice(index, index + 1).filter((id): id is string => id !== undefined),
        imageUrl: `data:image/jpeg;base64,${bytes.toString("base64")}`,
        ...(visualLesson ? { visualLesson } : {}),
      };
    });
    if (imageQuestions.length === 2 && randomInt(2) === 0) imageQuestions.reverse();
    const stored = this.#materialize({
      ...draft,
      questions: [...imageQuestions, ...draft.questions],
    }, [...sources, ...imageSources]);
    await this.#repository.save(stored);
    return toStudentQuiz(stored.quiz);
  }

  async get(quizId: string): Promise<StudentQuiz> {
    const stored = await this.#repository.getById(quizId);
    if (stored === undefined) {
      throw new AppError({ code: "NOT_FOUND", message: "Quiz not found", statusCode: 404 });
    }
    return toStudentQuiz(stored.quiz);
  }

  async seedFallback(): Promise<StudentQuiz> {
    const stored = this.#materialize(CURATED_AI_LITERACY_QUIZ, []);
    await this.#repository.save(stored);
    return toStudentQuiz(stored.quiz);
  }

  async #research(topic: string): Promise<readonly EvidenceSource[]> {
    if (this.#web === undefined) return [];
    try {
      const result = await this.#web.search({
        query: `${topic} documented misinformation examples primary source fact check`,
        maxResults: 6,
        fullContent: false,
      });
      return result.sources;
    } catch (error) {
      this.#onProviderError?.("quiz.research", error);
      return [];
    }
  }

  #prompt(input: QuizGenerationRequest, sources: readonly EvidenceSource[]): string {
    const evidence = sources.map((source) => ({
      id: source.id,
      title: source.title,
      url: source.url,
      excerpt: source.excerpt,
    }));
    return JSON.stringify({
      task: "Create an AI literacy quiz",
      requirements: {
        topic: input.topic,
        difficulty: input.difficulty,
        questionCount: input.questionCount,
        targetAudience: input.targetAudience,
        categories: input.categories,
        rules: [
          "Every correctChoiceIndex must point to an existing choice.",
          "Use only source IDs supplied below.",
          "When evidence is supplied, cite at least one supplied source ID in every fact-checking question.",
          "Do not use an AI detector prediction or visual/text style as authorship ground truth.",
          "Authorship questions require team_created, documented_human, or documented_ai provenance.",
          "If authorship is not established, ask a fact-checking or verification-strategy question instead.",
        ],
      },
      evidence,
    });
  }

  #validateDraft(
    draft: GeneratedQuiz,
    input: QuizGenerationRequest,
    sources: readonly EvidenceSource[],
  ): void {
    if (draft.questions.length !== input.questionCount) {
      throw this.#invalid("Generated quiz has the wrong question count");
    }
    const sourceIds = new Set(sources.map((source) => source.id));
    const prompts = new Set<string>();
    for (const question of draft.questions) {
      if (question.correctChoiceIndex >= question.choices.length) {
        throw this.#invalid("A correct answer index is outside the choices array");
      }
      if (new Set(question.choices.map((choice) => choice.toLowerCase())).size !== question.choices.length) {
        throw this.#invalid("Question choices must be unique");
      }
      const promptKey = question.prompt.toLowerCase();
      if (prompts.has(promptKey)) throw this.#invalid("Generated questions must be unique");
      prompts.add(promptKey);
      if (!input.categories.includes(question.category)) {
        throw this.#invalid("Generated question category was not requested");
      }
      if (question.difficulty !== input.difficulty) {
        throw this.#invalid("Generated question difficulty does not match the request");
      }
      if (question.category === "fact_checking" && sources.length > 0 && question.sourceIds.length === 0) {
        throw this.#invalid("A fact-checking question is missing its source");
      }
      if (question.sourceIds.some((id) => !sourceIds.has(id))) {
        throw this.#invalid("Generated question cited an unknown source");
      }
      if (
        (question.category === "image_detection" || question.category === "text_detection") &&
        question.authorshipBasis === "not_applicable"
      ) {
        throw this.#invalid("Authorship questions require established provenance");
      }
    }
  }

  #fallback(input: QuizGenerationRequest): GeneratedQuiz {
    const eligible = CURATED_AI_LITERACY_QUIZ.questions.filter((question) =>
      input.categories.includes(question.category),
    );
    const pool = eligible.length > 0 ? eligible : CURATED_AI_LITERACY_QUIZ.questions;
    const questions = Array.from({ length: input.questionCount }, (_, index) => {
      const base = pool[index % pool.length];
      if (base === undefined) throw this.#invalid("Fallback quiz is empty");
      return {
        ...base,
        prompt: index < pool.length ? base.prompt : `${base.prompt} (Practice ${index + 1})`,
        difficulty: input.difficulty,
      };
    });
    return {
      title: `${input.topic}: AI Literacy Practice`,
      description: `A curated ${input.difficulty} practice quiz for ${input.targetAudience}.`,
      questions,
    };
  }

  #materialize(
    draft: MaterializableQuiz,
    sources: readonly EvidenceSource[],
  ): StoredQuiz {
    const quizId = this.#runtime.id();
    const provenance: QuestionProvenance[] = [];
    const questions: QuizQuestion[] = draft.questions.map((item) => {
      const questionId = this.#runtime.id();
      const choices = item.choices.map((text) => ({ id: this.#runtime.id(), text }));
      const correctChoice = choices[item.correctChoiceIndex];
      if (correctChoice === undefined) throw this.#invalid("Correct choice is missing");
      provenance.push({
        questionId,
        sourceIds: item.sourceIds,
        authorshipBasis: item.authorshipBasis,
        notes: item.provenanceNotes,
      });
      return {
        id: questionId,
        kind: item.kind,
        prompt: item.prompt,
        choices,
        correctChoiceId: correctChoice.id,
        explanation: item.explanation,
        topic: item.topic,
        difficulty: item.difficulty,
        category: item.category,
        ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
        ...(item.visualLesson ? { visualLesson: item.visualLesson } : {}),
        ...(item.sourceIds.length > 0 ? { sourceIds: item.sourceIds } : {}),
      };
    });
    const quiz: Quiz = {
      id: quizId,
      title: draft.title,
      description: draft.description,
      questions,
      createdAt: this.#runtime.now().toISOString(),
      version: 1,
    };
    return { quiz, provenance, sources: [...sources] };
  }

  #invalid(message: string): AppError {
    return new AppError({
      code: "PROVIDER_RESPONSE_INVALID",
      message,
      statusCode: 502,
    });
  }
}
