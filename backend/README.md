# AI literacy backend

This package is the portable service backend for RealityCheck. It implements Gemini, open-source WebRouter, an optional commercial Nimble adapter, quiz generation, Human vs AI, evidence investigation, scoring, feedback, durable single-process JSON storage, and a protected HTTP transport. Base44 calls it through server functions; browsers never receive its credentials.

## Local checks

Requires Node.js 22+ and Python 3.11+ (upstream currently classifies 3.11-3.13; this workspace also passed live tests on 3.14).

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\python\requirements.txt
npm install
npm run typecheck
npm test
npm run demo
npm run start
```

If Python 3.13 is unavailable, `py -0p` lists installed interpreters. On macOS/Linux, use `python3 -m venv .venv` and `.venv/bin/python`.

## Configuration

Copy `.env.example` to `.env`. Set `GEMINI_API_KEY` only in that server-side file. Use `WEB_RESEARCH_PROVIDER=webrouter` and `WEBROUTER_PYTHON=.venv/Scripts/python.exe` for keyless open-source WebRouter. `NIMBLE_API_KEY` is optional and is used only when `WEB_RESEARCH_PROVIDER=nimble` selects the separate commercial adapter.

Live smoke tests make external requests and are intentionally separate from `npm test`:

```bash
npm run smoke:gemini
npm run diagnose:gemini
npm run smoke:integrations
npm run smoke:nimble
```

`diagnose:gemini` lists models available to the configured key and performs a direct official-SDK request without printing the key. `smoke:integrations` performs real WebRouter search/extraction, Gemini structured generation, non-fallback quiz generation, and evidence investigation.

`BACKEND_SERVICE_TOKEN` is required by `npm run start`. Keep it long and random and configure the same value as the Base44 `REALITYCHECK_BACKEND_TOKEN` secret. `/health` is public. Every `/v1/*` operation requires the service Bearer token. The default JSON database is `data/realitycheck.json` and should be backed by a persistent volume in deployment.

## Image rounds and demo setup

The **Images & video** classroom topic and Human vs. AI battles include documented image rounds. The backend ships the exact JPEGs it supplies to the browser and sends the same bytes to Gemini. See [image-provenance.json](assets/image-provenance.json) for the original sources. The JPEGs were resized and stripped of identifying metadata for the quiz. Spot It and Daily Challenge also include the pair.

For a connected demo, sign in with `npx base44 login` and link the checkout with `npx base44 link`. Configure `REALITYCHECK_BACKEND_URL` and `REALITYCHECK_BACKEND_TOKEN` in the Base44 app’s Secrets dashboard. For standalone local Worker testing, put those same names in an ignored root `.dev.vars` file, using a local backend URL and a local service token. Start Base44 local development with `npx base44 dev` and sign in separately inside the app as the educator or battle player. Student join links work without a Base44 account once the Worker is connected to the quiz service.

Gemini battles require `GEMINI_API_KEY` and `GEMINI_MODEL` in the backend environment. Evidence requires `WEB_RESEARCH_PROVIDER=webrouter` with the Python bridge installed, or `WEB_RESEARCH_PROVIDER=nimble` with a Nimble key. On macOS/Linux use `WEBROUTER_PYTHON=.venv/bin/python` when starting from the backend directory.

## Docker

```powershell
docker build -t realitycheck-backend .
docker run --rm -p 8788:8788 --env-file .env -v realitycheck-data:/app/data realitycheck-backend
```

The container includes Node 22, Python, the pinned WebRouter dependency, and the JSON-lines bridge. Terminate TLS at the managed host or reverse proxy. The JSON repository is limited to one backend process; migrate to a managed database before horizontal scaling.

## Mock data

Import `mockStudentQuiz` and the other deterministic fixtures from `src/mocks/index.ts`. The student fixture contains no private answer data. Mock values are for interface development and demos, not factual or model-generated output.

## Runtime architecture

- `src/application`: the eight frontend-facing operations.
- `src/services`: quiz, session, competition, evidence, scoring, feedback, and educational AI logic.
- `src/providers`: official Gemini, open-source WebRouter, optional commercial Nimble, and test adapters.
- `python`: pinned WebRouter dependency and a JSON-lines subprocess bridge.
- `src/repositories`: storage interfaces plus in-memory tests and serialized JSON persistence.
- `src/types`: shared public and server-side contracts.
- `src/http`: authenticated service routes and the Node HTTP server.

See [`../FRONTEND_INTEGRATION.md`](../FRONTEND_INTEGRATION.md) for exact handoff contracts.

See [`../BACKEND_PLAN.md`](../BACKEND_PLAN.md) for the architecture and phased implementation plan.
