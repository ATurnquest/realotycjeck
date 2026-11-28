import assert from "node:assert/strict";
import test from "node:test";

import { NimbleProvider, type NimbleClientLike } from "./nimble-provider.js";

test("NimbleProvider normalizes, validates, and deduplicates search sources", async () => {
  const fake = {
    search: async () => ({
      request_id: "request-1",
      total_results: 3,
      results: [
        {
          title: "One",
          description: "Evidence one",
          content: "",
          url: "https://example.com/report?utm_source=test",
          metadata: { country: "CA", entity_type: "SearchResult", locale: "en", position: 1 },
        },
        {
          title: "Duplicate",
          description: "Same URL",
          content: "",
          url: "https://example.com/report",
          metadata: { country: "CA", entity_type: "SearchResult", locale: "en", position: 2 },
        },
        {
          title: "Invalid",
          description: "Bad URL",
          content: "",
          url: "javascript:alert(1)",
          metadata: { country: "CA", entity_type: "SearchResult", locale: "en", position: 3 },
        },
      ],
    }),
    extract: { run: async () => ({}) },
  } as unknown as NimbleClientLike;
  const provider = new NimbleProvider({ client: fake, now: () => new Date("2026-01-01Z") });
  const result = await provider.search({ query: "claim", maxResults: 5 });
  assert.equal(result.sources.length, 1);
  assert.equal(result.sources[0]?.url, "https://example.com/report?utm_source=test");
  assert.equal(result.metadata.requestId, "request-1");
});

test("NimbleProvider normalizes extracted markdown", async () => {
  const fake = {
    search: async () => ({}),
    extract: {
      run: async () => ({
        data: { markdown: "# Verified page" },
        metadata: {},
        status: "success",
        task_id: "task-1",
        url: "https://example.com/page",
      }),
    },
  } as unknown as NimbleClientLike;
  const provider = new NimbleProvider({ client: fake, now: () => new Date("2026-01-01Z") });
  const result = await provider.extract({ url: "https://example.com/page" });
  assert.equal(result.content, "# Verified page");
  assert.equal(result.contentType, "markdown");
});
