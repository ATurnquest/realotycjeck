import { GoogleGenAI } from "@google/genai";

import { readConfig, requireSecret } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import { getSanitizedErrorDiagnostic } from "../errors/diagnostic.js";

async function main(): Promise<void> {
  const config = readConfig();
  const apiKey = requireSecret(config.gemini.apiKey, "GEMINI_API_KEY");
  const configuredModel = config.gemini.model;
  if (configuredModel === undefined) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "GEMINI_MODEL is required for this provider",
      statusCode: 500,
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: config.providers.timeoutMs,
      retryOptions: { attempts: 1 },
    },
  });
  const availableModels: string[] = [];
  const pager = await ai.models.list({ config: { pageSize: 100 } });
  for await (const model of pager) {
    if (model.name && model.supportedActions?.includes("generateContent")) {
      availableModels.push(model.name.replace(/^models\//, ""));
    }
  }
  const normalizedConfigured = configuredModel.replace(/^models\//, "");
  let directGeneration: Record<string, unknown> | undefined;
  let generationError: ReturnType<typeof getSanitizedErrorDiagnostic> | undefined;
  try {
    const response = await ai.models.generateContent({
      model: configuredModel,
      contents: "Reply with exactly: direct Gemini request passed",
      config: { temperature: 0, maxOutputTokens: 30 },
    });
    directGeneration = {
      text: response.text,
      modelVersion: response.modelVersion,
      responseId: response.responseId,
    };
  } catch (error) {
    generationError = getSanitizedErrorDiagnostic(error, [apiKey]);
  }
  const ok = generationError === undefined;
  console.log(JSON.stringify({
    ok,
    keyLoaded: true,
    configuredModel,
    configuredModelAvailable: availableModels.includes(normalizedConfigured),
    availableGenerateContentModels: availableModels,
    ...(directGeneration !== undefined ? { directGeneration } : {}),
    ...(generationError !== undefined ? { generationError } : {}),
  }, null, 2));
  if (!ok) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    ok: false,
    diagnostic: getSanitizedErrorDiagnostic(error, [process.env.GEMINI_API_KEY]),
  }, null, 2));
  process.exitCode = 1;
});
