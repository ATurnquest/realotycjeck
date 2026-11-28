import { z } from "zod";

import { createBackendApplication } from "../application/create-application.js";
import { readConfig } from "../config/env.js";
import { getSanitizedErrorDiagnostic } from "../errors/diagnostic.js";
import { GeminiProvider } from "../providers/gemini/gemini-provider.js";
import { WebRouterProvider } from "../providers/webrouter/webrouter-provider.js";

const config = readConfig();

async function main(): Promise<void> {
  if (!config.gemini.apiKey || !config.gemini.model) {
    throw new Error("GEMINI_API_KEY and GEMINI_MODEL must be configured");
  }
  if (config.webResearch.provider !== "webrouter") {
    throw new Error("WEB_RESEARCH_PROVIDER must be webrouter for the live integration smoke test");
  }

  const gemini = new GeminiProvider({
    apiKey: config.gemini.apiKey,
    model: config.gemini.model,
    timeoutMs: config.providers.timeoutMs,
    retryAttempts: config.providers.retryAttempts,
  });
  const web = new WebRouterProvider({
    ...(config.webResearch.pythonExecutable !== undefined
      ? { pythonExecutable: config.webResearch.pythonExecutable }
      : {}),
    ...(config.webResearch.webRouterProvider !== undefined
      ? { provider: config.webResearch.webRouterProvider }
      : {}),
    timeoutMs: config.providers.timeoutMs,
  });

  const search = await web.search({
    query: "documented real-world examples of AI-generated misinformation fact check",
    maxResults: 4,
  });
  const firstSource = search.sources[0];
  if (firstSource === undefined) throw new Error("Live WebRouter search returned no sources");
  const extracted = await web.extract({ url: firstSource.url });

  const structured = await gemini.generateStructured({
    schemaName: "integration smoke result",
    schema: z.object({
      status: z.literal("passed"),
      evidenceCount: z.number().int().min(1),
    }),
    systemInstruction: "Return only the requested structured result.",
    prompt: JSON.stringify({
      task: "Confirm that structured JSON generation works",
      requiredStatus: "passed",
      evidenceCount: search.sources.length,
    }),
    temperature: 0,
  });

  const providerErrors: unknown[] = [];
  const application = createBackendApplication(config, {
    ai: gemini,
    web,
    onProviderError: (_operation, error) => providerErrors.push(error),
  });
  const quiz = await application.generateQuiz({
    topic: "AI misinformation and evidence verification",
    difficulty: "intermediate",
    questionCount: 3,
    targetAudience: "high school and university learners",
    categories: ["fact_checking", "verification_strategy"],
  });
  const storedQuiz = await application.getStoredQuiz(quiz.id);
  const citedQuestionCount = storedQuiz.provenance.filter(
    (item) => item.sourceIds.length > 0,
  ).length;
  const usedCuratedFallback = quiz.description.startsWith("A curated ");
  if (usedCuratedFallback) {
    throw providerErrors[0] ?? new Error(
      "Quiz generation used the curated fallback instead of live Gemini output",
    );
  }

  const investigation = await application.researchEvidence({
    statement:
      "An AI-generated robocall impersonating Joe Biden targeted New Hampshire primary voters in 2024.",
  });

  console.log(JSON.stringify({
    ok: true,
    liveProviders: true,
    webRouter: {
      searchProvider: search.metadata.underlyingProvider,
      searchResultCount: search.sources.length,
      extractionProvider: extracted.metadata.underlyingProvider,
      extractedCharacters: extracted.content.length,
      extractedUrl: extracted.url,
    },
    gemini: {
      model: structured.model,
      structuredStatus: structured.value.status,
      structuredEvidenceCount: structured.value.evidenceCount,
    },
    quiz: {
      id: quiz.id,
      questionCount: quiz.questions.length,
      citedQuestionCount,
      usedCuratedFallback,
    },
    evidence: {
      sourceCount: investigation.sources.length,
      verdict: investigation.claims[0]?.verdict,
      citedEvidenceCount: investigation.claims[0]?.evidence.length ?? 0,
    },
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({
    ok: false,
    diagnostic: getSanitizedErrorDiagnostic(error, [config.gemini.apiKey]),
  }, null, 2));
  process.exitCode = 1;
});
