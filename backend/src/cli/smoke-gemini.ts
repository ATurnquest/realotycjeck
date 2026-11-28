import { readConfig, requireSecret } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import { getSanitizedErrorDiagnostic } from "../errors/diagnostic.js";
import { GeminiProvider } from "../providers/gemini/gemini-provider.js";

async function main(): Promise<void> {
  const config = readConfig();
  const apiKey = requireSecret(config.gemini.apiKey, "GEMINI_API_KEY");
  if (config.gemini.model === undefined) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "GEMINI_MODEL is required for this provider",
      statusCode: 500,
    });
  }
  const provider = new GeminiProvider({
    apiKey,
    model: config.gemini.model,
    timeoutMs: config.providers.timeoutMs,
    retryAttempts: config.providers.retryAttempts,
  });
  const response = await provider.generateText({
    prompt: "Reply with exactly: Gemini backend smoke test passed",
    temperature: 0,
    maxOutputTokens: 30,
  });
  console.log(JSON.stringify({
    ok: true,
    provider: response.metadata.provider,
    model: response.model,
    text: response.value,
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    ok: false,
    diagnostic: getSanitizedErrorDiagnostic(error, [process.env.GEMINI_API_KEY]),
  }));
  process.exitCode = 1;
});
