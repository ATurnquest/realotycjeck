import type { z } from "zod";

import type { AIGenerationResult } from "../types/ai.js";

export interface TextGenerationRequest {
  readonly prompt: string;
  readonly systemInstruction?: string;
  readonly temperature?: number;
  readonly maxOutputTokens?: number;
}

export interface StructuredGenerationRequest<T> extends TextGenerationRequest {
  readonly schema: z.ZodType<T>;
  readonly schemaName: string;
  readonly image?: ImageAnalysisRequest["image"];
}

export interface ImageAnalysisRequest extends TextGenerationRequest {
  readonly image: {
    readonly mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
    readonly base64Data: string;
  };
}

export interface AIProvider {
  generateText(request: TextGenerationRequest): Promise<AIGenerationResult<string>>;
  generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<AIGenerationResult<T>>;
  analyzeImage(request: ImageAnalysisRequest): Promise<AIGenerationResult<string>>;
}
