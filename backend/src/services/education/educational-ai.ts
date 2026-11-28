import type { AIProvider, ImageAnalysisRequest } from "../../providers/ai-provider.js";

export class EducationalAIService {
  constructor(private readonly ai: AIProvider) {}

  async explain(concept: string, audience: string): Promise<string> {
    const result = await this.ai.generateText({
      systemInstruction: "Give accurate, age-appropriate AI literacy guidance and clearly state uncertainty.",
      prompt: `Explain ${concept} for ${audience}. Include one verification habit the learner can use.`,
      temperature: 0.2,
    });
    return result.value;
  }

  async generateSyntheticText(topic: string, purpose: string): Promise<string> {
    const result = await this.ai.generateText({
      systemInstruction: "Generate synthetic educational sample text. Do not imitate a living author or present invented facts as real.",
      prompt: `Create a clearly labeled synthetic text sample about ${topic} for this purpose: ${purpose}.`,
      temperature: 0.8,
    });
    return result.value;
  }

  async analyzeImage(request: ImageAnalysisRequest): Promise<string> {
    const result = await this.ai.analyzeImage(request);
    return result.value;
  }
}
