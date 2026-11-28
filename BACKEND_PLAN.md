# RealityCheck backend plan

## Current architecture

RealityCheck now uses a two-runtime deployment boundary:

```text
React/TanStack browser
  -> Base44 createServerFn gateway (Base44 auth + server secrets)
    -> authenticated HTTPS request
      -> portable Node 22 backend
        -> Gemini (@google/genai)
        -> open-source WebRouter (isolated Python bridge)
        -> JSON persistence volume
```

The Cloudflare Worker used by Base44 cannot launch the Python subprocess required by WebRouter. The backend is therefore packaged as a separate container. Browser code never receives the backend service token, Gemini key, provider configuration, answer keys, or raw provider errors.

## Implemented milestone

- Official Gemini text, image, and schema-validated structured generation.
- Gemini model discovery and sanitized diagnostics.
- Keyless open-source `webrouter==0.16.0` search/extraction via `from web_router import WebRouter`.
- Optional commercial Nimble adapter, selected only with `WEB_RESEARCH_PROVIDER=nimble`.
- Evidence-backed quiz generation with curated resilience fallback.
- Shared classroom quizzes: the educator publishes once; every join code resolves to the same stored quiz.
- Server-authoritative answers, abstentions, grading, confidence calibration, explanations, and citations.
- Real Gemini Human vs AI answers after the human submits; no probabilistic simulator.
- Evidence investigation with normalized/deduplicated URLs and citation/excerpt validation.
- Deterministic metrics plus optional Gemini-written educational feedback.
- Service-to-service Bearer authentication, request validation, bounded request bodies, timeouts, safe public errors, and secret-redacted diagnostics.
- Durable local/container JSON repository with serialized writes; in-memory repositories remain available for tests.
- Docker packaging for Node and Python and a Base44 server-function gateway.

## Source layout

- `backend/src/http`: protected HTTP transport and Node server.
- `backend/src/application`: provider-independent application facade.
- `backend/src/services`: classroom, quiz, competition, evidence, scoring, and feedback logic.
- `backend/src/providers`: Gemini, WebRouter, optional Nimble, and deterministic test adapters.
- `backend/src/repositories`: in-memory and JSON persistence implementations.
- `backend/src/types`: canonical public/private data contracts.
- `backend/python`: pinned WebRouter bridge and Python dependencies.
- `src/lib/realitycheck.server.js`: Base44-only outbound service client.
- `src/lib/server-fns.js`: validated frontend RPC boundary.
- `src/lib/backendGameAdapter.js`: maps safe backend quiz data to the existing game presentation.

## Remaining production work

1. Deploy `backend/Dockerfile` behind managed HTTPS and persistent storage.
2. Add identical `REALITYCHECK_BACKEND_URL` and `REALITYCHECK_BACKEND_TOKEN` secrets to Base44; configure the token as `BACKEND_SERVICE_TOKEN` on the backend.
3. Add platform rate limiting and observability at the container ingress.
4. Replace the single-file repository with a managed database before multi-instance scaling. JSON persistence is intentionally safe for one backend process only.
5. Run browser end-to-end tests against the linked Base44 deployment. Local backend tests cannot authenticate a real Base44 user.
6. Add classroom ownership/closure controls if educators need to manage already-published rooms.

## Safety invariants

- Correct answers are absent from `StudentQuiz` and appear only in the post-submission reveal.
- The AI challenger receives the same prompt/choices as the human, never the answer key.
- Web content is untrusted; Gemini assessments may cite only supplied source IDs and exact retrieved excerpts.
- Provider failures are never converted into fabricated live results. Curated quiz fallback is explicitly educational content; Human vs AI requires Gemini.
- `.env`, virtual environments, dependencies, persistent data, and build output remain untracked.
