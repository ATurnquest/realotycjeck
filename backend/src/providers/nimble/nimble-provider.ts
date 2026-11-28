import Nimble from "@nimble-way/nimble-js";

import { AppError } from "../../errors/app-error.js";
import type {
  EvidenceSource,
  WebDocument,
  WebExtractRequest,
  WebSearchQuery,
  WebSearchResult,
} from "../../types/web.js";
import { deduplicateSources, requirePublicHttpUrl } from "../../utils/url.js";
import { mapProviderError } from "../provider-errors.js";
import type { WebResearchProvider } from "../web-research-provider.js";

export interface NimbleProviderOptions {
  readonly apiKey?: string;
  readonly timeoutMs?: number;
  readonly retryAttempts?: number;
  readonly now?: () => Date;
  readonly client?: NimbleClientLike;
}

export interface NimbleClientLike {
  search: Nimble["search"];
  extract: Pick<Nimble["extract"], "run">;
}

export class NimbleProvider implements WebResearchProvider {
  readonly #client: NimbleClientLike;
  readonly #now: () => Date;
  readonly #timeoutMs: number;

  constructor(options: NimbleProviderOptions) {
    if (options.client === undefined && !options.apiKey?.trim()) {
      throw new AppError({
        code: "CONFIGURATION_ERROR",
        message: "Nimble API key is required",
        statusCode: 500,
      });
    }
    this.#timeoutMs = options.timeoutMs ?? 30_000;
    this.#now = options.now ?? (() => new Date());
    this.#client =
      options.client ??
      new Nimble({
        apiKey: options.apiKey,
        timeout: this.#timeoutMs,
        maxRetries: options.retryAttempts ?? 2,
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
    try {
      const response = await this.#client.search({
        query: query.query,
        max_results: limit,
        search_depth: "standard",
        safe_search: "strict",
        full_content: query.fullContent ?? false,
        ...(query.allowedDomains !== undefined
          ? { include_domains: [...query.allowedDomains] }
          : {}),
        ...(query.excludeDomains !== undefined
          ? { exclude_domains: [...query.excludeDomains] }
          : {}),
        ...(query.publishedAfter !== undefined
          ? { start_date: query.publishedAfter.slice(0, 10) }
          : {}),
      } as Parameters<Nimble["search"]>[0]);
      const retrievedAt = this.#now().toISOString();
      const sources: EvidenceSource[] = response.results.flatMap((item, index) => {
        try {
          requirePublicHttpUrl(item.url);
        } catch {
          return [];
        }
        const publishedAt = this.#publishedAt(item.additional_data);
        return [{
          id: `nimble:${response.request_id}:${index}`,
          url: item.url,
          title: item.title || item.url,
          excerpt: item.description || item.content.slice(0, 500),
          retrievedAt,
          ...(item.content ? { content: item.content } : {}),
          ...(publishedAt !== undefined ? { publishedAt } : {}),
        }];
      });
      return {
        sources: deduplicateSources(sources, limit),
        metadata: { provider: "nimble", requestId: response.request_id },
      };
    } catch (error) {
      throw mapProviderError("Nimble", error);
    }
  }

  async extract(request: WebExtractRequest): Promise<WebDocument> {
    requirePublicHttpUrl(request.url);
    try {
      const response = await this.#client.extract.run({
        url: request.url,
        formats: ["markdown", "html"],
        render: "auto",
        markdown_backend: "main_content",
        realtime_total_timeout: this.#timeoutMs,
      });
      if (response.status !== "success") {
        throw new AppError({
          code: "PROVIDER_RESPONSE_INVALID",
          message: `Nimble extraction ended with status ${response.status}`,
          statusCode: 502,
        });
      }
      const markdown = response.data.markdown?.trim();
      const html = response.data.html?.trim();
      const content = markdown || html;
      if (!content) {
        throw new AppError({
          code: "PROVIDER_RESPONSE_INVALID",
          message: "Nimble extraction returned no page content",
          statusCode: 502,
        });
      }
      requirePublicHttpUrl(response.url);
      return {
        url: response.url,
        content,
        contentType: markdown ? "markdown" : "html",
        retrievedAt: this.#now().toISOString(),
        metadata: { provider: "nimble", requestId: response.task_id },
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw mapProviderError("Nimble", error);
    }
  }

  #publishedAt(data: Record<string, unknown> | null | undefined): string | undefined {
    if (!data) return undefined;
    for (const key of ["published_at", "publish_date", "date"]) {
      const value = data[key];
      if (typeof value === "string" && !Number.isNaN(Date.parse(value))) {
        return new Date(value).toISOString();
      }
    }
    return undefined;
  }
}
