import type {
  WebDocument,
  WebExtractRequest,
  WebSearchQuery,
  WebSearchResult,
} from "../types/web.js";

export interface WebResearchProvider {
  search(query: WebSearchQuery): Promise<WebSearchResult>;
  extract(request: WebExtractRequest): Promise<WebDocument>;
}
