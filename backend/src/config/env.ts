import { AppError } from "../errors/app-error.js";

export type RuntimeEnvironment = "development" | "test" | "production";
export type LogLevel = "debug" | "info" | "warn" | "error";
export type WebResearchProviderName = "mock" | "webrouter" | "nimble";

export interface BackendConfig {
  readonly runtime: RuntimeEnvironment;
  readonly logLevel: LogLevel;
  readonly gemini: {
    readonly apiKey?: string;
    readonly model?: string;
  };
  readonly nimble: {
    readonly apiKey?: string;
  };
  readonly webResearch: {
    readonly provider: WebResearchProviderName;
    readonly pythonExecutable?: string;
    readonly webRouterProvider?: string;
  };
  readonly providers: {
    readonly timeoutMs: number;
    readonly retryAttempts: number;
  };
  readonly server: {
    readonly host: string;
    readonly port: number;
    readonly serviceToken?: string;
    readonly dataFile: string;
  };
}

const RUNTIMES: readonly RuntimeEnvironment[] = [
  "development",
  "test",
  "production",
];
const LOG_LEVELS: readonly LogLevel[] = ["debug", "info", "warn", "error"];
const WEB_RESEARCH_PROVIDERS: readonly WebResearchProviderName[] = [
  "mock",
  "webrouter",
  "nimble",
];

function optionalValue(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

function enumValue<T extends string>(
  name: string,
  value: string | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  if (value === undefined || value.trim() === "") return fallback;
  if (allowed.includes(value as T)) return value as T;

  throw new AppError({
    code: "CONFIGURATION_ERROR",
    message: `${name} must be one of: ${allowed.join(", ")}`,
    statusCode: 500,
    isOperational: true,
    details: { variable: name },
  });
}

function integerValue(
  name: string,
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: `${name} must be an integer between ${minimum} and ${maximum}`,
      statusCode: 500,
      details: { variable: name },
    });
  }
  return parsed;
}

/** Parses backend-only environment variables without loading a file or logging secrets. */
export function readConfig(
  environment: NodeJS.ProcessEnv = process.env,
): BackendConfig {
  const runtime = enumValue(
    "NODE_ENV",
    environment.NODE_ENV,
    RUNTIMES,
    "development",
  );
  const logLevel = enumValue(
    "LOG_LEVEL",
    environment.LOG_LEVEL,
    LOG_LEVELS,
    "info",
  );
  const geminiApiKey = optionalValue(environment.GEMINI_API_KEY);
  const geminiModel = optionalValue(environment.GEMINI_MODEL);
  const nimbleApiKey = optionalValue(environment.NIMBLE_API_KEY);
  const webResearchProvider = enumValue(
    "WEB_RESEARCH_PROVIDER",
    environment.WEB_RESEARCH_PROVIDER,
    WEB_RESEARCH_PROVIDERS,
    "mock",
  );
  const pythonExecutable = optionalValue(environment.WEBROUTER_PYTHON);
  const webRouterProvider = optionalValue(environment.WEBROUTER_PROVIDER);
  const timeoutMs = integerValue(
    "PROVIDER_TIMEOUT_MS",
    environment.PROVIDER_TIMEOUT_MS,
    30_000,
    1_000,
    300_000,
  );
  const retryAttempts = integerValue(
    "PROVIDER_RETRY_ATTEMPTS",
    environment.PROVIDER_RETRY_ATTEMPTS,
    3,
    1,
    6,
  );
  const host = optionalValue(environment.BACKEND_HOST) ?? "127.0.0.1";
  const port = integerValue("BACKEND_PORT", environment.BACKEND_PORT, 8788, 1, 65_535);
  const serviceToken = optionalValue(environment.BACKEND_SERVICE_TOKEN);
  const dataFile = optionalValue(environment.BACKEND_DATA_FILE) ?? "data/realitycheck.json";

  return Object.freeze({
    runtime,
    logLevel,
    gemini: Object.freeze({
      ...(geminiApiKey !== undefined ? { apiKey: geminiApiKey } : {}),
      ...(geminiModel !== undefined ? { model: geminiModel } : {}),
    }),
    nimble: Object.freeze({
      ...(nimbleApiKey !== undefined ? { apiKey: nimbleApiKey } : {}),
    }),
    webResearch: Object.freeze({
      provider: webResearchProvider,
      ...(pythonExecutable !== undefined ? { pythonExecutable } : {}),
      ...(webRouterProvider !== undefined ? { webRouterProvider } : {}),
    }),
    providers: Object.freeze({ timeoutMs, retryAttempts }),
    server: Object.freeze({
      host,
      port,
      ...(serviceToken !== undefined ? { serviceToken } : {}),
      dataFile,
    }),
  });
}

/** Retrieves a secret at the point a provider is used, never at module import time. */
export function requireSecret(
  value: string | undefined,
  variableName: "GEMINI_API_KEY" | "NIMBLE_API_KEY" | "BACKEND_SERVICE_TOKEN",
): string {
  if (value !== undefined && value.trim() !== "") return value;

  throw new AppError({
    code: "CONFIGURATION_ERROR",
    message: `${variableName} is required for this provider`,
    statusCode: 500,
    isOperational: true,
    details: { variable: variableName },
  });
}
