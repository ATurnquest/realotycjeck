import type { AIGenerationResult } from "../../types/ai.js";
import type {
  AIProvider,
  ImageAnalysisRequest,
  StructuredGenerationRequest,
  TextGenerationRequest,
} from "../ai-provider.js";

export class MockAIProvider implements AIProvider {
  readonly #structured: unknown[];
  readonly #text: string;

  constructor(options: { structured?: readonly unknown[]; text?: string } = {}) {
    this.#structured = [...(options.structured ?? [])];
    this.#text = options.text ?? "Mock educational explanation.";
  }

  async generateText(_request: TextGenerationRequest): Promise<AIGenerationResult<string>> {
    return this.#result(this.#text);
  }

  async generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<AIGenerationResult<T>> {
    const value = this.#structured.shift();
    return this.#result(request.schema.parse(value));
  }

  async analyzeImage(_request: ImageAnalysisRequest): Promise<AIGenerationResult<string>> {
    return this.#result(this.#text);
  }

  #result<T>(value: T): AIGenerationResult<T> {
    return { value, model: "mock-model", metadata: { provider: "mock" } };
  }
}
