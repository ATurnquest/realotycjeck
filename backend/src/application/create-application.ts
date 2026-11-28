import type { BackendConfig } from "../config/env.js";
import { readConfig } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import type { AIProvider } from "../providers/ai-provider.js";
import { GeminiProvider } from "../providers/gemini/gemini-provider.js";
import { MockWebProvider } from "../providers/mock/mock-web-provider.js";
import { NimbleProvider } from "../providers/nimble/nimble-provider.js";
import { WebRouterProvider } from "../providers/webrouter/webrouter-provider.js";
import type { WebResearchProvider } from "../providers/web-research-provider.js";
import {
  InMemoryAIChallengeCache,
  InMemoryQuizRepository,
  InMemoryQuizSessionRepository,
  InMemoryResultRepository,
} from "../repositories/in-memory.js";
import { CompetitionService } from "../services/competition/competition-service.js";
import { EvidenceService } from "../services/evidence/evidence-service.js";
import { FeedbackService } from "../services/feedback/feedback-service.js";
import { QuizGeneratorService } from "../services/quiz/quiz-generator.js";
import { QuizSessionService } from "../services/quiz/quiz-session-service.js";
import { ScoringService } from "../services/scoring/scoring-service.js";
import type { RuntimeContext } from "../utils/ids.js";
import type {
  AIChallengeCache,
  QuizRepository,
  QuizSessionRepository,
  ResultRepository,
} from "../repositories/interfaces.js";
import { BackendApplication } from "./backend-application.js";

export interface ApplicationOverrides {
  readonly ai?: AIProvider;
  readonly web?: WebResearchProvider;
  readonly runtime?: RuntimeContext;
  /** Trusted server-side diagnostics hook; never pass its errors to a browser. */
  readonly onProviderError?: (operation: string, error: unknown) => void;
  readonly repositories?: {
    readonly quizzes: QuizRepository;
    readonly sessions: QuizSessionRepository;
    readonly results: ResultRepository;
    readonly challengeCache: AIChallengeCache;
  };
}

export function createBackendApplication(
  config: BackendConfig = readConfig(),
  overrides: ApplicationOverrides = {},
): BackendApplication {
  const ai = overrides.ai ?? createGemini(config);
  const web = overrides.web ?? createWebProvider(config);
  const quizzes = overrides.repositories?.quizzes ?? new InMemoryQuizRepository();
  const sessions = overrides.repositories?.sessions ?? new InMemoryQuizSessionRepository();
  const results = overrides.repositories?.results ?? new InMemoryResultRepository();
  const challengeCache = overrides.repositories?.challengeCache ?? new InMemoryAIChallengeCache();
  const scoring = new ScoringService(results);
  const generator = new QuizGeneratorService({
    repository: quizzes,
    web,
    ...(ai !== undefined ? { ai } : {}),
    ...(overrides.runtime !== undefined ? { runtime: overrides.runtime } : {}),
    ...(overrides.onProviderError !== undefined
      ? { onProviderError: overrides.onProviderError }
      : {}),
  });
  const sessionService = new QuizSessionService(
    quizzes,
    sessions,
    scoring,
    overrides.runtime,
  );
  const evidence = new EvidenceService(web, ai, overrides.runtime);
  const feedback = new FeedbackService(
    quizzes,
    sessions,
    results,
    scoring,
    ai,
    overrides.runtime,
  );
  const competition =
    ai === undefined
      ? undefined
      : new CompetitionService(ai, quizzes, sessions, challengeCache);
  return new BackendApplication(
    generator,
    sessionService,
    evidence,
    feedback,
    quizzes,
    competition,
  );
}

function createGemini(config: BackendConfig): AIProvider | undefined {
  if (config.gemini.apiKey === undefined || config.gemini.model === undefined) return undefined;
  return new GeminiProvider({
    apiKey: config.gemini.apiKey,
    model: config.gemini.model,
    timeoutMs: config.providers.timeoutMs,
    retryAttempts: config.providers.retryAttempts,
  });
}

function createWebProvider(config: BackendConfig): WebResearchProvider {
  switch (config.webResearch.provider) {
    case "mock":
      return new MockWebProvider();
    case "webrouter":
      return new WebRouterProvider({
        ...(config.webResearch.pythonExecutable !== undefined
          ? { pythonExecutable: config.webResearch.pythonExecutable }
          : {}),
        ...(config.webResearch.webRouterProvider !== undefined
          ? { provider: config.webResearch.webRouterProvider }
          : {}),
        timeoutMs: config.providers.timeoutMs,
      });
    case "nimble":
      if (config.nimble.apiKey === undefined) {
        throw new AppError({
          code: "CONFIGURATION_ERROR",
          message: "NIMBLE_API_KEY is required when WEB_RESEARCH_PROVIDER=nimble",
          statusCode: 500,
        });
      }
      return new NimbleProvider({
        apiKey: config.nimble.apiKey,
        timeoutMs: config.providers.timeoutMs,
        retryAttempts: config.providers.retryAttempts,
      });
  }
}
