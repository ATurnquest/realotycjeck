import { AppError } from "./app-error.js";

export interface SanitizedErrorDiagnostic {
  readonly appCode?: string;
  readonly name: string;
  readonly status?: number;
  readonly providerCode?: string | number;
  readonly message: string;
}

function recordOf(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

function deepestCause(error: unknown): unknown {
  let current = error;
  const seen = new Set<unknown>();
  while (!seen.has(current)) {
    seen.add(current);
    const record = recordOf(current);
    if (record?.cause === undefined) break;
    current = record.cause;
  }
  return current;
}

function sanitize(message: string, secrets: readonly (string | undefined)[]): string {
  let value = message;
  for (const secret of secrets) {
    if (secret) value = value.replaceAll(secret, "[REDACTED]");
  }
  return value
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]")
    .replace(/([?&](?:key|api_key)=)[^&\s]+/gi, "$1[REDACTED]")
    .replace(/(Authorization:\s*Bearer\s+)[^\s]+/gi, "$1[REDACTED]")
    .slice(0, 2000);
}

/** For trusted local logs only. Never includes stacks, request bodies, or credentials. */
export function getSanitizedErrorDiagnostic(
  error: unknown,
  secrets: readonly (string | undefined)[] = [],
): SanitizedErrorDiagnostic {
  const root = deepestCause(error);
  const record = recordOf(root);
  const outer = recordOf(error);
  const message =
    root instanceof Error
      ? root.message
      : typeof record?.message === "string"
        ? record.message
        : "Unknown provider error";
  const status = typeof record?.status === "number" ? record.status : undefined;
  const providerCode =
    typeof record?.code === "string" || typeof record?.code === "number"
      ? record.code
      : undefined;
  return {
    ...(error instanceof AppError ? { appCode: error.code } : {}),
    name:
      root instanceof Error
        ? root.name
        : typeof record?.name === "string"
          ? record.name
          : "Error",
    ...(status !== undefined ? { status } : {}),
    ...(providerCode !== undefined ? { providerCode } : {}),
    message: sanitize(message || String(outer?.message ?? "Unknown provider error"), secrets),
  };
}
