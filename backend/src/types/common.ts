export type EntityId = string;
export type IsoDateTime = string;

export interface ModelUsage {
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  readonly totalTokens?: number;
}

export interface ProviderMetadata {
  readonly provider: "gemini" | "nimble" | "webrouter" | "mock";
  /** The concrete backend selected by a routing provider such as WebRouter. */
  readonly underlyingProvider?: string;
  readonly requestId?: string;
  readonly durationMs?: number;
}

export type ServiceResult<T> =
  | { readonly ok: true; readonly data: T }
  | {
      readonly ok: false;
      readonly error: { readonly code: string; readonly message: string };
    };
