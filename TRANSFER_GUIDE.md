# Feature branch and deployment guide

The backend has been integrated into the actual RealityCheck repository on `feature/ai-backend`. No direct push to `main` is required or recommended.

## Local Windows setup

```powershell
git switch feature/ai-backend
cd backend
Copy-Item .env.example .env
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\python\requirements.txt
npm ci
```

Set these values privately in `backend/.env`:

```dotenv
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=a_model_reported_by_npm_run_diagnose_gemini
WEB_RESEARCH_PROVIDER=webrouter
WEBROUTER_PYTHON=.venv/Scripts/python.exe
BACKEND_SERVICE_TOKEN=a_long_random_service_token
```

Never add that file to Git. Start and verify:

```powershell
npm run typecheck
npm test
npm run demo
npm run diagnose:gemini
npm run smoke:gemini
npm run smoke:integrations
npm run start
```

The backend listens at `http://127.0.0.1:8788` by default. `/health` is public; all `/v1/*` routes require `Authorization: Bearer <BACKEND_SERVICE_TOKEN>`.

## Base44 secrets

Configure these with the Base44 secret manager, never a `VITE_*` variable:

- `REALITYCHECK_BACKEND_URL`: deployed HTTPS origin, with no trailing slash.
- `REALITYCHECK_BACKEND_TOKEN`: exactly the backend's `BACKEND_SERVICE_TOKEN`.

`src/lib/realitycheck.server.js` reads them only through `base44:runtime`. Browser components invoke validated TanStack server functions; they never call the container directly.

## Container deployment

```powershell
cd backend
docker build -t realitycheck-backend .
docker run --rm -p 8788:8788 --env-file .env -v realitycheck-data:/app/data realitycheck-backend
```

Or copy `compose.example.yml` to `compose.yml` and run `docker compose up --build`. Use a managed host that provides TLS, a persistent volume, and private environment variables. Do not expose plain HTTP on the public internet.

## Safe Git handoff

```powershell
git status --short
git diff --check
git add .gitignore backend src BACKEND_PLAN.md FRONTEND_INTEGRATION.md TRANSFER_GUIDE.md README.md
git commit -m "feat: integrate RealityCheck AI backend"
git push -u origin feature/ai-backend
```

Open a pull request for review. Do not push or merge directly to `main`. Inspect the diff before staging so unrelated teammate work is not included.

## Deployment constraint

The Base44/Cloudflare runtime cannot execute the WebRouter Python subprocess. The Node+Python container is therefore required for live keyless WebRouter. The current JSON repository supports one process; use a database before horizontal scaling.
