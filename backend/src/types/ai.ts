import type { ModelUsage, ProviderMetadata } from "./common.js";

export interface AIGenerationRequest {
  readonly prompt: string;
  readonly systemInstruction?: string;
  readonly responseSchema?: Readonly<Record<string, unknown>>;
  readonly temperature?: number;
}

export interface AIGenerationResult<T> {
  readonly value: T;
  readonly model: string;
  readonly usage?: ModelUsage;
  readonly metadata: ProviderMetadata;
}
