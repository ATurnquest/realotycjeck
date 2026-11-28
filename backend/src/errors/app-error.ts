import type { ErrorCode } from "./error-code.js";

export interface AppErrorOptions {
  readonly code: ErrorCode;
  readonly message: string;
  readonly statusCode?: number;
  readonly isOperational?: boolean;
  readonly details?: Readonly<Record<string, unknown>>;
  readonly cause?: unknown;
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly isOperational: boolean;
  readonly details?: Readonly<Record<string, unknown>>;

  constructor(options: AppErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
    this.isOperational = options.isOperational ?? true;
    if (options.details !== undefined) this.details = options.details;
  }
}
