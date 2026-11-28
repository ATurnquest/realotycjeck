import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { z } from "zod";

import { AppError } from "../../errors/app-error.js";
import type {
  EvidenceSource,
  WebDocument,
  WebExtractRequest,
  WebSearchQuery,
  WebSearchResult,
} from "../../types/web.js";
import { deduplicateSources, requirePublicHttpUrl } from "../../utils/url.js";
import type { WebResearchProvider } from "../web-research-provider.js";

const bridgeErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    type: z.string(),
    message: z.string(),
    provider: z.string().nullable().optional(),
  }),
});

const bridgeBaseSchema = z.object({
  ok: z.literal(true),
  provider: z.string().min(1),
  requestId: z.string().nullable().optional(),
  elapsedSeconds: z.number().nullable().optional(),
});

const searchResponseSchema = bridgeBaseSchema.extend({
  results: z.array(z.object({
    url: z.string(),
    title: z.string(),
    description: z.string(),
    content: z.string(),
    publishedDate: z.string().nullable().optional(),
  })),
});

const extractResponseSchema = bridgeBaseSchema.extend({
  documents: z.array(z.object({
    url: z.string(),
    title: z.string(),
    content: z.string(),
    format: z.string().nullable().optional(),
    publishedDate: z.string().nullable().optional(),
    statusCode: z.number().nullable().optional(),
  })),
});

type BridgeRequest = Record<string, unknown>;
type BridgeResult = unknown;
export type WebRouterBridgeRunner = (request: BridgeRequest) => Promise<BridgeResult>;

export interface WebRouterProviderOptions {
  readonly pythonExecutable?: string;
  readonly provider?: string;
  readonly timeoutMs?: number;
  readonly now?: () => Date;
  readonly runner?: WebRouterBridgeRunner;
}

/** Uses the official Python WebRouter package without exposing a browser-side API. */
export class WebRouterProvider implements WebResearchProvider {
  readonly #provider: string | undefined;
  readonly #timeoutMs: number;
  readonly #now: () => Date;
  readonly #run: WebRouterBridgeRunner;

  constructor(options: WebRouterProviderOptions = {}) {
    this.#provider = options.provider?.trim() || undefined;
    this.#timeoutMs = options.timeoutMs ?? 30_000;
    this.#now = options.now ?? (() => new Date());
    this.#run = options.runner ?? createSubprocessRunner({
      ...(options.pythonExecutable !== undefined
        ? { pythonExecutable: options.pythonExecutable }
        : {}),
      timeoutMs: this.#timeoutMs,
    });
  }

  async search(query: WebSearchQuery): Promise<WebSearchResult> {
    if (!query.query.trim()) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Search query cannot be empty",
        statusCode: 400,
      });
    }
    const limit = Math.min(Math.max(query.maxResults ?? 8, 1), 20);
    const raw = await this.#run({
      operation: "search",
      query: query.query,
      maxResults: limit,
      timeoutSeconds: this.#timeoutMs / 1000,
      ...(this.#provider !== undefined ? { provider: this.#provider } : {}),
      ...(query.allowedDomains !== undefined ? { allowedDomains: [...query.allowedDomains] } : {}),
      ...(query.excludeDomains !== undefined ? { excludeDomains: [...query.excludeDomains] } : {}),
    });
    const response = parseBridgeResponse(searchResponseSchema, raw);
    const retrievedAt = this.#now().toISOString();
    const sources: EvidenceSource[] = response.results.flatMap((item) => {
      try {
        requirePublicHttpUrl(item.url);
      } catch {
        return [];
      }
      const publishedAt = normalizeDate(item.publishedDate);
      const content = item.content.trim();
      return [{
        id: `webrouter:${response.provider}:${shortHash(item.url)}`,
        url: item.url,
        title: item.title.trim() || item.url,
        excerpt: item.description.trim() || content.slice(0, 500),
        retrievedAt,
        ...(content ? { content } : {}),
        ...(publishedAt !== undefined ? { publishedAt } : {}),
      }];
    });
    return {
      sources: deduplicateSources(sources, limit),
      metadata: metadata(response),
    };
  }

  async extract(request: WebExtractRequest): Promise<WebDocument> {
    requirePublicHttpUrl(request.url);
    const raw = await this.#run({
      operation: "extract",
      url: request.url,
      timeoutSeconds: this.#timeoutMs / 1000,
      ...(this.#provider !== undefined ? { provider: this.#provider } : {}),
    });
    const response = parseBridgeResponse(extractResponseSchema, raw);
    const document = response.documents[0];
    if (document === undefined || !document.content.trim()) {
      throw new AppError({
        code: "PROVIDER_RESPONSE_INVALID",
        message: "WebRouter extraction returned no page content",
        statusCode: 502,
      });
    }
    requirePublicHttpUrl(document.url);
    const format = document.format?.toLowerCase();
    return {
      url: document.url,
      ...(document.title.trim() ? { title: document.title.trim() } : {}),
      content: document.content.trim(),
      contentType: format === "html" ? "html" : format === "text" ? "text" : "markdown",
      retrievedAt: this.#now().toISOString(),
      metadata: metadata(response),
    };
  }
}

function metadata(response: {
  provider: string;
  requestId?: string | null | undefined;
  elapsedSeconds?: number | null | undefined;
}) {
  return {
    provider: "webrouter" as const,
    underlyingProvider: response.provider,
    ...(response.requestId ? { requestId: response.requestId } : {}),
    ...(response.elapsedSeconds !== undefined && response.elapsedSeconds !== null
      ? { durationMs: Math.round(response.elapsedSeconds * 1000) }
      : {}),
  };
}

function normalizeDate(value: string | null | undefined): string | undefined {
  return value && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : undefined;
}

function shortHash(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function parseBridgeResponse<T extends z.ZodType>(schema: T, raw: unknown): z.output<T> {
  const bridgeError = bridgeErrorSchema.safeParse(raw);
  if (bridgeError.success) {
    const provider = bridgeError.data.error.provider
      ? ` (${bridgeError.data.error.provider})`
      : "";
    throw new AppError({
      code: bridgeError.data.error.type.toLowerCase().includes("timeout")
        ? "TIMEOUT"
        : "PROVIDER_UNAVAILABLE",
      message: `WebRouter${provider} request failed`,
      statusCode: 503,
      cause: new Error(`${bridgeError.data.error.type}: ${bridgeError.data.error.message}`),
    });
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError({
      code: "PROVIDER_RESPONSE_INVALID",
      message: "WebRouter bridge returned an invalid response",
      statusCode: 502,
      cause: parsed.error,
    });
  }
  return parsed.data;
}

function createSubprocessRunner(options: {
  pythonExecutable?: string;
  timeoutMs: number;
}): WebRouterBridgeRunner {
  const backendRoot = fileURLToPath(new URL("../../../", import.meta.url));
  const pythonExecutable = options.pythonExecutable ?? fileURLToPath(new URL(
    process.platform === "win32" ? "../../../.venv/Scripts/python.exe" : "../../../.venv/bin/python",
    import.meta.url,
  ));
  const script = fileURLToPath(new URL("../../../python/webrouter_bridge.py", import.meta.url));
  return (request) => new Promise((resolve, reject) => {
    const child = spawn(pythonExecutable, [script], {
      cwd: backendRoot,
      shell: false,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let overflow = false;
    const maxOutput = 5 * 1024 * 1024;
    const timer = setTimeout(() => {
      child.kill();
      reject(new AppError({
        code: "TIMEOUT",
        message: "WebRouter subprocess timed out",
        statusCode: 504,
      }));
    }, options.timeoutMs + 2_000);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
      if (stdout.length > maxOutput) {
        overflow = true;
        child.kill();
      }
    });
    child.stderr.on("data", (chunk: string) => {
      stderr = `${stderr}${chunk}`.slice(-4_000);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(new AppError({
        code: "CONFIGURATION_ERROR",
        message: `Unable to start WebRouter Python: ${error.message}`,
        statusCode: 500,
        cause: error,
      }));
    });
    child.on("close", () => {
      clearTimeout(timer);
      if (overflow) {
        reject(new AppError({
          code: "PROVIDER_RESPONSE_INVALID",
          message: "WebRouter bridge response exceeded the safe size limit",
          statusCode: 502,
        }));
        return;
      }
      const line = stdout.trim().split(/\r?\n/u).at(-1);
      if (!line) {
        reject(new AppError({
          code: "PROVIDER_UNAVAILABLE",
          message: "WebRouter bridge returned no response",
          statusCode: 503,
          ...(stderr ? { cause: new Error(stderr.trim()) } : {}),
        }));
        return;
      }
      try {
        resolve(JSON.parse(line));
      } catch (error) {
        reject(new AppError({
          code: "PROVIDER_RESPONSE_INVALID",
          message: "WebRouter bridge returned malformed JSON",
          statusCode: 502,
          cause: error,
        }));
      }
    });
    child.stdin.end(JSON.stringify(request));
  });
}
