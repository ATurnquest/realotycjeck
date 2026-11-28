import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";

import { GeminiProvider, type GeminiClientLike } from "./gemini-provider.js";

function client(response: object): GeminiClientLike {
  return {
    models: {
      generateContent: async () => response,
    },
  } as unknown as GeminiClientLike;
}

test("GeminiProvider validates structured JSON responses", async () => {
  const provider = new GeminiProvider({
    model: "test-model",
    client: client({ text: '{"answer":42}', modelVersion: "test-model" }),
  });
  const result = await provider.generateStructured({
    prompt: "test",
    schemaName: "test response",
    schema: z.object({ answer: z.number() }),
  });
  assert.deepEqual(result.value, { answer: 42 });
});

test("GeminiProvider rejects malformed structured output", async () => {
  const provider = new GeminiProvider({
    model: "test-model",
    client: client({ text: "not-json" }),
  });
  await assert.rejects(
    provider.generateStructured({
      prompt: "test",
      schemaName: "test response",
      schema: z.object({ answer: z.number() }),
    }),
    { code: "PROVIDER_RESPONSE_INVALID" },
  );
});

test("GeminiProvider maps transient provider failures", async () => {
  const provider = new GeminiProvider({
    model: "test-model",
    client: {
      models: {
        generateContent: async () => {
          throw Object.assign(new Error("unavailable"), { status: 503 });
        },
      },
    } as unknown as GeminiClientLike,
  });
  await assert.rejects(provider.generateText({ prompt: "test" }), {
    code: "PROVIDER_UNAVAILABLE",
  });
});

test("GeminiProvider distinguishes rejected models from an outage", async () => {
  const provider = new GeminiProvider({
    model: "retired-model",
    client: {
      models: {
        generateContent: async () => {
          throw Object.assign(new Error("model is not available"), { status: 404 });
        },
      },
    } as unknown as GeminiClientLike,
  });
  await assert.rejects(provider.generateText({ prompt: "test" }), {
    code: "PROVIDER_RESPONSE_INVALID",
    message: "Gemini rejected the configured model or request",
  });
});

test("GeminiProvider sends a reduced generation schema and retains property names", async () => {
  let receivedSchema: unknown;
  const provider = new GeminiProvider({
    model: "test-model",
    client: {
      models: {
        generateContent: async (input) => {
          receivedSchema = input.config?.responseJsonSchema;
          return { text: '{"description":"valid value"}' } as never;
        },
      },
    },
  });
  await provider.generateStructured({
    prompt: "test",
    schemaName: "constrained response",
    schema: z.object({ description: z.string().min(3).max(20) }),
  });
  const serialized = JSON.stringify(receivedSchema);
  assert.match(serialized, /"description":\{"type":"string"\}/u);
  assert.doesNotMatch(serialized, /maxLength|minLength/u);
});
