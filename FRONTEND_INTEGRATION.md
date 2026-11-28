# Frontend integration contract

## RealityCheck transport (implemented)

The canonical domain interface remains `backend/src/types/contracts.ts`. The current app maps it to a protected service transport as follows:

| App operation | Backend transport |
| --- | --- |
| Educator publishes a room | `POST /v1/classrooms` |
| Student joins the published quiz | `POST /v1/classrooms/join` |
| Signed-in learner starts Human vs AI | `POST /v1/battles` |
| Submit/abstain and receive reveal | `POST /v1/sessions/:id/answers` |
| Ask Gemini the same question | `POST /v1/sessions/:id/challenge` |
| Authoritative result | `GET /v1/sessions/:id/results` |
| Personalized feedback | `GET /v1/sessions/:id/feedback` |
| Signed-in evidence investigation | `POST /v1/evidence` |

These are service endpoints, not browser APIs. `src/lib/server-fns.js` is the browser-facing RPC boundary and `src/lib/realitycheck.server.js` attaches the server-only Bearer token. Educator publishing, Human vs AI, and evidence investigation require Base44 authentication. Joining a classroom is intentionally anonymous; it still passes through the trusted Base44 gateway. The external service should expose `/v1/*` only over HTTPS.

The backend JSON repository is the source of truth for published rooms and sessions. The legacy Base44 `GameRoom` entity is not written by the live workflow, avoiding conflicting quiz copies.

The sections below document the transport-independent data contract behind that adapter.

The canonical TypeScript interface is `backend/src/types/contracts.ts`. Browser code must receive only the return values documented here. It must never import provider adapters, environment configuration, `StoredQuiz`, or `getStoredQuiz`.

Provider choice is intentionally absent from every frontend request. WebRouter, Gemini, Python paths, API keys, routed-provider metadata, and provider diagnostics remain server-side. Existing mock exports and every public frontend contract remain unchanged by the WebRouter integration.

## Shared conventions

- IDs are opaque strings and timestamps are ISO 8601 strings.
- Confidence is from `0` through `1`; percentages and calibration are from `0` through `100`.
- `StudentQuizQuestion` intentionally omits `correctChoiceId`, `explanation`, `sourceIds`, and provenance.
- Provider errors should be serialized with `toPublicError`; credentials, causes, and stack traces stay server-side.

## Example client boundary

Until a transport is chosen, frontend code can depend on `BackendContract`:

```ts
import type { BackendContract } from "./backend/src/types/contracts.js";

export async function loadPracticeQuiz(backend: BackendContract) {
  return backend.generateQuiz({
    topic: "evaluating online claims",
    difficulty: "beginner",
    questionCount: 4,
    targetAudience: "high-school students",
    categories: ["fact_checking", "verification_strategy"],
  });
}
```

For immediate UI development, use exports from `backend/src/mocks/index.ts`. Replace the mock implementation—not component state shapes—when Base44 functions become available.

## `generateQuiz`

Request:

```json
{
  "topic": "evaluating online claims",
  "difficulty": "beginner",
  "questionCount": 4,
  "targetAudience": "high-school students",
  "categories": ["fact_checking", "verification_strategy"]
}
```

Allowed difficulties: `beginner`, `intermediate`, `advanced`. Allowed categories: `image_detection`, `text_detection`, `fact_checking`, `verification_strategy`. Question count is `1`–`20`.

Response (`StudentQuiz`):

```json
{
  "id": "quiz_01",
  "title": "Evaluating Online Claims",
  "description": "Practice finding and comparing evidence.",
  "createdAt": "2026-11-28T16:00:00.000Z",
  "version": 1,
  "questions": [
    {
      "id": "question_01",
      "kind": "single_choice",
      "prompt": "What should you do first when a statistic has no citation?",
      "choices": [
        { "id": "choice_01", "text": "Share it" },
        { "id": "choice_02", "text": "Find and inspect the original source" }
      ],
      "topic": "verification",
      "difficulty": "beginner",
      "category": "verification_strategy"
    }
  ]
}
```

## `getQuiz`

```ts
const quiz = await backend.getQuiz("quiz_01");
```

Returns the same safe `StudentQuiz` shape. Unknown IDs produce `NOT_FOUND`.

## `startQuiz`

Request:

```json
{ "quizId": "quiz_01", "learnerId": "learner_01" }
```

`learnerId` is optional. Response:

```json
{
  "sessionId": "session_01",
  "quiz": {
    "id": "quiz_01",
    "title": "Evaluating Online Claims",
    "description": "Practice finding and comparing evidence.",
    "createdAt": "2026-11-28T16:00:00.000Z",
    "version": 1,
    "questions": []
  }
}
```

The actual response contains the complete student-safe question array.

## `submitAnswer`

Request:

```json
{
  "sessionId": "session_01",
  "questionId": "question_01",
  "choiceId": "choice_02",
  "confidence": 0.8
}
```

Response:

```json
{
  "sessionId": "session_01",
  "questionId": "question_01",
  "accepted": true,
  "isCorrect": true,
  "answeredCount": 1,
  "totalQuestions": 4,
  "reveal": {
    "correctChoiceId": "choice_02",
    "explanation": "Inspecting the original source provides necessary context.",
    "sourceCitations": []
  }
}
```

A question can be submitted once per session. Confidence is optional. To choose "unsure" or record a timeout, omit `choiceId` and send `"abstained": true`; the backend grades it as incorrect and still returns the educational reveal. `sourceCitations` contains validated URLs only after submission.

## `challengeAI`

Request:

```json
{ "sessionId": "session_01", "questionId": "question_01" }
```

The human must submit that question first. Gemini receives only the prompt and choices shown to the human—never the answer key, explanation, or provenance.

```json
{
  "sessionId": "session_01",
  "questionId": "question_01",
  "selectedChoiceId": "choice_02",
  "confidence": 0.76,
  "explanation": "The original source provides direct evidence.",
  "isCorrect": true,
  "humanScore": 1,
  "aiScore": 1,
  "result": "tie",
  "cached": false
}
```

Result is `human_wins`, `ai_wins`, or `tie`. Caching never affects scoring.

## `researchEvidence`

Request:

```json
{ "statement": "The city reduced emissions by 40 percent in one year." }
```

Response:

```json
{
  "id": "factcheck_01",
  "input": "The city reduced emissions by 40 percent in one year.",
  "claims": [
    {
      "id": "claim_01",
      "claim": "The city reduced emissions by 40 percent in one year.",
      "verdict": "insufficient_evidence",
      "confidence": 0,
      "reasoning": "No usable cited evidence was retrieved. This does not prove the claim true, false, or AI-generated.",
      "evidence": []
    }
  ],
  "sources": [],
  "checkedAt": "2026-11-28T16:05:00.000Z",
  "howToVerify": [
    "Find the city's original emissions report.",
    "Compare its measurement period with independent reporting."
  ]
}
```

Verdicts are `supported`, `contradicted`, `mixed`, and `insufficient_evidence`. Every evidence reference maps to an item in `sources` with a validated HTTP(S) URL returned by research.

## `getQuizResults`

Request: `{ "sessionId": "session_01" }`

```json
{
  "sessionId": "session_01",
  "quizId": "quiz_01",
  "correct": 3,
  "total": 4,
  "percentage": 75,
  "confidenceCalibration": 86.5,
  "byCategory": [
    { "category": "verification_strategy", "correct": 2, "total": 2, "percentage": 100 },
    { "category": "fact_checking", "correct": 1, "total": 2, "percentage": 50 }
  ],
  "completed": true
}
```

All numbers are calculated deterministically by the backend, not Gemini.

## `getFeedback`

Request: `{ "sessionId": "session_01", "learnerId": "learner_01" }`

```json
{
  "learnerId": "learner_01",
  "summary": "You consistently checked claims before accepting them.",
  "strengths": ["Strong performance in verification strategy"],
  "growthAreas": ["Practice fact checking"],
  "recommendations": [
    {
      "topic": "fact checking",
      "action": "Compare a primary source with independent reporting.",
      "rationale": "Triangulation reveals unsupported conclusions and missing context.",
      "priority": "high"
    }
  ],
  "generatedAt": "2026-11-28T16:06:00.000Z"
}
```

Scores are calculated first. Gemini may phrase coaching but cannot change results. Deterministic feedback remains available if Gemini fails.

## Mock-to-live migration

1. Build screens against `mockStudentQuiz`, `mockCompetitionMatch`, `mockFactCheckResult`, and `mockPersonalizedFeedback`.
2. Keep answer keys out of browser state; `mockStudentQuiz` is the only quiz fixture exported for frontend use.
3. When Base44 is connected, implement a thin `BackendContract` client using its actual function invocation mechanism.
4. Replace the mock object passed into components with that client.
5. Keep grading, AI challenges, source validation, and credentials on the server.

The current local WebRouter adapter launches Python and therefore cannot be copied into browser code or assumed to run inside Base44. Once Base44's server-function/runtime model is known, connect `BackendContract` to a server capable of hosting Node plus the Python bridge, or deploy WebRouter as a separately protected service. No frontend state shape needs to change for either option.
