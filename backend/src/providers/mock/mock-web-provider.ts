import type {
  EvidenceSource,
  WebDocument,
  WebExtractRequest,
  WebSearchQuery,
  WebSearchResult,
} from "../../types/web.js";
import type { WebResearchProvider } from "../web-research-provider.js";

export class MockWebProvider implements WebResearchProvider {
  readonly #sources: readonly EvidenceSource[];
  readonly #documents: ReadonlyMap<string, WebDocument>;

  constructor(options: {
    sources?: readonly EvidenceSource[];
    documents?: readonly WebDocument[];
  } = {}) {
    this.#sources = options.sources ?? [];
    this.#documents = new Map((options.documents ?? []).map((item) => [item.url, item]));
  }

  async search(query: WebSearchQuery): Promise<WebSearchResult> {
    return {
      sources: this.#sources.slice(0, query.maxResults ?? this.#sources.length),
      metadata: { provider: "mock" },
    };
  }

  async extract(request: WebExtractRequest): Promise<WebDocument> {
    const document = this.#documents.get(request.url);
    if (document !== undefined) return document;
    return {
      url: request.url,
      content: "Mock extracted content",
      contentType: "text",
      retrievedAt: "2026-01-15T12:00:00.000Z",
      metadata: { provider: "mock" },
    };
  }
}
