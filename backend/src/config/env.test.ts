import assert from "node:assert/strict";
import test from "node:test";

import { readConfig, requireSecret } from "./env.js";

test("readConfig uses safe defaults and does not require provider keys", () => {
  assert.deepEqual(readConfig({}), {
    runtime: "development",
    logLevel: "info",
    gemini: {},
    nimble: {},
    webResearch: { provider: "mock" },
    providers: { timeoutMs: 30000, retryAttempts: 3 },
    server: {
      host: "127.0.0.1",
      port: 8788,
      dataFile: "data/realitycheck.json",
    },
  });
});

test("requireSecret fails only when a provider is requested", () => {
  assert.throws(() => requireSecret(undefined, "GEMINI_API_KEY"), {
    name: "AppError",
    message: "GEMINI_API_KEY is required for this provider",
  });
});
