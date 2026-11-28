import assert from "node:assert/strict";
import test from "node:test";

import { MockAIProvider } from "../../providers/mock/mock-ai-provider.js";
import { MockWebProvider } from "../../providers/mock/mock-web-provider.js";
import { EvidenceService } from "./evidence-service.js";

const source = {
  id: "source-1",
  url: "https://example.edu/report",
  title: "Primary report",
  excerpt: "The documented value was 42 percent.",
  retrievedAt: "2026-01-01T00:00:00.000Z",
  content: "The documented value was 42 percent. Internal full page body.",
};

test("evidence investigation retains real URLs and valid cited excerpts", async () => {
  const ai = new MockAIProvider({ structured: [
    { centralClaim: "The documented value was 42 percent.", queries: ["documented value 42 percent"] },
    {
      verdict: "supported",
      confidence: 0.8,
      reasoning: "The supplied report states the value directly.",
      evidence: [{ sourceId: "source-1", excerpt: source.excerpt, supportsClaim: true }],
      howToVerify: ["Open the report and inspect its methodology."],
    },
  ] });
  const result = await new EvidenceService(
    new MockWebProvider({ sources: [source] }),
    ai,
  ).investigate("The documented value was 42 percent.");
  assert.equal(result.claims[0]?.verdict, "supported");
  assert.equal(result.sources[0]?.url, source.url);
  assert.equal("content" in result.sources[0]!, false);
});

test("invalid or fabricated citations degrade to insufficient evidence", async () => {
  const ai = new MockAIProvider({ structured: [
    { centralClaim: "A claim", queries: ["A claim evidence"] },
    {
      verdict: "contradicted",
      confidence: 0.9,
      reasoning: "Unsupported model reasoning.",
      evidence: [{ sourceId: "fake-source", excerpt: "invented", supportsClaim: false }],
      howToVerify: ["Check a primary source."],
    },
  ] });
  const result = await new EvidenceService(
    new MockWebProvider({ sources: [source] }),
    ai,
  ).investigate("A claim");
  assert.equal(result.claims[0]?.verdict, "insufficient_evidence");
  assert.equal(result.claims[0]?.confidence, 0);
});
