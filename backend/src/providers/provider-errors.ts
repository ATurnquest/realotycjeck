import { AppError } from "../errors/app-error.js";

function statusOf(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("status" in error)) return undefined;
  return typeof error.status === "number" ? error.status : undefined;
}

export function mapProviderError(provider: string, error: unknown): AppError {
  if (error instanceof AppError) return error;
  const status = statusOf(error);

  if (status === 429) {
    return new AppError({
      code: "RATE_LIMITED",
      message: `${provider} rate limit reached`,
      statusCode: 503,
      cause: error,
    });
  }
  if (status === 408 || status === 504 || (error instanceof Error && error.name === "AbortError")) {
    return new AppError({
      code: "TIMEOUT",
      message: `${provider} request timed out`,
      statusCode: 504,
      cause: error,
    });
  }
  if (status === 401 || status === 403) {
    return new AppError({
      code: "CONFIGURATION_ERROR",
      message: `${provider} credentials were rejected`,
      statusCode: 500,
      cause: error,
    });
  }
  if (status === 400 || status === 404 || status === 422) {
    return new AppError({
      code: "PROVIDER_RESPONSE_INVALID",
      message: `${provider} rejected the configured model or request`,
      statusCode: 502,
      cause: error,
    });
  }

  return new AppError({
    code: "PROVIDER_UNAVAILABLE",
    message: `${provider} is currently unavailable`,
    statusCode: 503,
    cause: error,
  });
}
