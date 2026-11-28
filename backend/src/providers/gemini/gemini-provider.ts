import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { AppError } from "../../errors/app-error.js";
import type { AIGenerationResult } from "../../types/ai.js";
import type { ModelUsage } from "../../types/common.js";
import type {
  AIProvider,
  ImageAnalysisRequest,
  StructuredGenerationRequest,
  TextGenerationRequest,
} from "../ai-provider.js";
import { mapProviderError } from "../provider-errors.js";

export interface GeminiProviderOptions {
  readonly apiKey?: string;
  readonly model: string;
  readonly timeoutMs?: number;
  readonly retryAttempts?: number;
  readonly client?: GeminiClientLike;
}

type GenerateContentInput = Parameters<GoogleGenAI["models"]["generateContent"]>[0];
type GenerateContentOutput = Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>;

export interface GeminiClientLike {
  readonly models: {
    generateContent(input: GenerateContentInput): Promise<GenerateContentOutput>;
  };
}

export class GeminiProvider implements AIProvider {
  readonly #client: GeminiClientLike;
  readonly #model: string;

  constructor(options: GeminiProviderOptions) {
    if ((options.client === undefined && !options.apiKey?.trim()) || !options.model.trim()) {
      throw new AppError({
        code: "CONFIGURATION_ERROR",
        message: "Gemini API key and model are required",
        statusCode: 500,
      });
    }
    this.#model = options.model;
    this.#client =
      options.client ??
      new GoogleGenAI({
        apiKey: options.apiKey as string,
        httpOptions: {
          timeout: options.timeoutMs ?? 30_000,
          retryOptions: {
            attempts: options.retryAttempts ?? 3,
            initialDelay: 0.5,
            maxDelay: 4,
            expBase: 2,
            jitter: 0.5,
            httpStatusCodes: [408, 429, 500, 502, 503, 504],
          },
        },
      });
  }

  async generateText(
    request: TextGenerationRequest,
  ): Promise<AIGenerationResult<string>> {
    try {
      const response = await this.#client.models.generateContent({
        model: this.#model,
        contents: request.prompt,
        config: this.#config(request),
      });
      const text = response.text?.trim();
      if (!text) throw this.#invalidResponse("Gemini returned no text");
      return this.#result(text, response);
    } catch (error) {
      throw mapProviderError("Gemini", error);
    }
  }

  async generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<AIGenerationResult<T>> {
    try {
      const response = await this.#client.models.generateContent({
        model: this.#model,
        contents: request.image ? [
          { text: request.prompt },
          { inlineData: { mimeType: request.image.mimeType, data: request.image.base64Data } },
        ] : request.prompt,
        config: {
          ...this.#config(request),
          responseMimeType: "application/json",
          // Gemini enforces a finite grammar for structured output. Zod's full
          // nested length/range constraints can exceed that grammar's state
          // limit, so send the structural shape and enforce every constraint
          // with Zod below after parsing.
          responseJsonSchema: simplifyGenerationSchema(z.toJSONSchema(request.schema)),
        },
      });
      const text = response.text?.trim();
      if (!text) throw this.#invalidResponse("Gemini returned no structured output");

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch (error) {
        throw this.#invalidResponse("Gemini returned invalid JSON", error);
      }
      const validated = request.schema.safeParse(parsed);
      if (!validated.success) {
        throw this.#invalidResponse(
          `Gemini response did not match ${request.schemaName}`,
          validated.error,
        );
      }
      return this.#result(validated.data, response);
    } catch (error) {
      if (error instanceof AppError && error.code === "PROVIDER_RESPONSE_INVALID") throw error;
      throw mapProviderError("Gemini", error);
    }
  }

  async analyzeImage(
    request: ImageAnalysisRequest,
  ): Promise<AIGenerationResult<string>> {
    const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
    if (!allowedMimeTypes.has(request.image.mimeType) || !request.image.base64Data.trim()) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "A supported non-empty base64 image is required",
        statusCode: 400,
      });
    }
    try {
      const response = await this.#client.models.generateContent({
        model: this.#model,
        contents: [
          { text: request.prompt },
          {
            inlineData: {
              mimeType: request.image.mimeType,
              data: request.image.base64Data,
            },
          },
        ],
        config: this.#config(request),
      });
      const text = response.text?.trim();
      if (!text) throw this.#invalidResponse("Gemini returned no image analysis");
      return this.#result(text, response);
    } catch (error) {
      throw mapProviderError("Gemini", error);
    }
  }

  #config(request: TextGenerationRequest) {
    return {
      ...(request.systemInstruction !== undefined
        ? { systemInstruction: request.systemInstruction }
        : {}),
      ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
      ...(request.maxOutputTokens !== undefined
        ? { maxOutputTokens: request.maxOutputTokens }
        : {}),
    };
  }

  #result<T>(
    value: T,
    response: {
      readonly responseId?: string;
      readonly modelVersion?: string;
      readonly usageMetadata?: {
        readonly promptTokenCount?: number;
        readonly candidatesTokenCount?: number;
        readonly totalTokenCount?: number;
      };
    },
  ): AIGenerationResult<T> {
    const usage: ModelUsage = {
      ...(response.usageMetadata?.promptTokenCount !== undefined
        ? { inputTokens: response.usageMetadata.promptTokenCount }
        : {}),
      ...(response.usageMetadata?.candidatesTokenCount !== undefined
        ? { outputTokens: response.usageMetadata.candidatesTokenCount }
        : {}),
      ...(response.usageMetadata?.totalTokenCount !== undefined
        ? { totalTokens: response.usageMetadata.totalTokenCount }
        : {}),
    };
    return {
      value,
      model: response.modelVersion ?? this.#model,
      ...(Object.keys(usage).length > 0 ? { usage } : {}),
      metadata: {
        provider: "gemini",
        ...(response.responseId !== undefined ? { requestId: response.responseId } : {}),
      },
    };
  }

  #invalidResponse(message: string, cause?: unknown): AppError {
    return new AppError({
      code: "PROVIDER_RESPONSE_INVALID",
      message,
      statusCode: 502,
      cause,
    });
  }
}

const VALIDATION_ONLY_SCHEMA_KEYS = new Set([
  "$schema",
  "description",
  "examples",
  "format",
  "maxItems",
  "maxLength",
  "maximum",
  "minItems",
  "minLength",
  "minimum",
  "multipleOf",
  "pattern",
]);

function simplifyGenerationSchema(value: unknown, isNameMap = false): unknown {
  if (Array.isArray(value)) return value.map((item) => simplifyGenerationSchema(item));
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => isNameMap || !VALIDATION_ONLY_SCHEMA_KEYS.has(key))
      .map(([key, nested]) => [
        key,
        simplifyGenerationSchema(nested, key === "properties" || key === "$defs"),
      ]),
  );
}
