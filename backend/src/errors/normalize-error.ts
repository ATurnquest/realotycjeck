import { AppError } from "./app-error.js";

export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  return new AppError({
    code: "INTERNAL_ERROR",
    message: "An unexpected error occurred",
    statusCode: 500,
    isOperational: false,
    cause: error,
  });
}

export interface PublicErrorBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: Readonly<Record<string, unknown>>;
  };
}

/** Produces a safe response body; unexpected error messages and causes stay private. */
export function toPublicError(error: unknown): PublicErrorBody {
  const normalized = normalizeError(error);
  const expose = normalized.isOperational;

  return {
    error: {
      code: expose ? normalized.code : "INTERNAL_ERROR",
      message: expose ? normalized.message : "An unexpected error occurred",
      ...(expose && normalized.details !== undefined
        ? { details: normalized.details }
        : {}),
    },
  };
}
