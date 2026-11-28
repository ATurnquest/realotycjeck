import { readConfig, requireSecret } from "../config/env.js";
import { NimbleProvider } from "../providers/nimble/nimble-provider.js";

async function main(): Promise<void> {
  const config = readConfig();
  const apiKey = requireSecret(config.nimble.apiKey, "NIMBLE_API_KEY");
  const provider = new NimbleProvider({
    apiKey,
    timeoutMs: config.providers.timeoutMs,
    retryAttempts: config.providers.retryAttempts,
  });
  const response = await provider.search({
    query: "official guidance for evaluating AI generated information",
    maxResults: 2,
  });
  console.log(JSON.stringify({
    ok: true,
    provider: response.metadata.provider,
    resultCount: response.sources.length,
    sources: response.sources.map(({ title, url }) => ({ title, url })),
  }, null, 2));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown smoke-test error";
  console.error(JSON.stringify({ ok: false, message }));
  process.exitCode = 1;
});
