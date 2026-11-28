import type { IsoDateTime, ProviderMetadata } from "./common.js";

export interface WebSearchQuery {
  readonly query: string;
  readonly maxResults?: number;
  readonly allowedDomains?: readonly string[];
  readonly publishedAfter?: IsoDateTime;
  readonly excludeDomains?: readonly string[];
  readonly fullContent?: boolean;
}

export interface EvidenceSource {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly excerpt: string;
  readonly publisher?: string;
  readonly publishedAt?: IsoDateTime;
  readonly retrievedAt: IsoDateTime;
  readonly content?: string;
}

export interface WebExtractRequest {
  readonly url: string;
}

export interface WebSearchResult {
  readonly sources: readonly EvidenceSource[];
  readonly metadata: ProviderMetadata;
}

export interface WebDocument {
  readonly url: string;
  readonly title?: string;
  readonly content: string;
  readonly contentType: "markdown" | "text" | "html";
  readonly retrievedAt: IsoDateTime;
  readonly metadata: ProviderMetadata;
}
