import assert from "node:assert/strict";
import test from "node:test";

import { WebRouterProvider } from "./webrouter-provider.js";

test("WebRouterProvider normalizes results and preserves the routed provider", async () => {
  const provider = new WebRouterProvider({
    now: () => new Date("2026-01-01Z"),
    runner: async () => ({
      ok: true,
      provider: "nimble-keyless",
      requestId: "request-1",
      elapsedSeconds: 0.25,
      results: [{
        url: "https://example.com/report?utm_source=test",
        title: "Report",
        description: "Evidence",
        content: "Full evidence",
        publishedDate: "2025-12-01",
      }],
    }),
  });
  const result = await provider.search({ query: "claim" });
  assert.equal(result.sources.length, 1);
  assert.equal(result.metadata.provider, "webrouter");
  assert.equal(result.metadata.underlyingProvider, "nimble-keyless");
  assert.equal(result.metadata.durationMs, 250);
});

test("WebRouterProvider normalizes extracted content", async () => {
  const provider = new WebRouterProvider({
    runner: async () => ({
      ok: true,
      provider: "jina",
      documents: [{
        url: "https://example.com/report",
        title: "Report",
        content: "# Evidence",
        format: "markdown",
      }],
    }),
  });
  const document = await provider.extract({ url: "https://example.com/report" });
  assert.equal(document.content, "# Evidence");
  assert.equal(document.metadata.underlyingProvider, "jina");
});
