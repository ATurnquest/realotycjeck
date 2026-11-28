import type {
  CompetitionMatch,
  FactCheckResult,
  PersonalizedFeedback,
  Quiz,
  StudentQuiz,
} from "../types/index.js";
import { toStudentQuiz } from "../services/quiz/quiz-mapper.js";

const MOCK_TIME = "2026-01-15T12:00:00.000Z";

const mockQuiz = {
  id: "quiz-ai-basics-001",
  title: "AI Literacy Basics",
  description: "A short practice quiz about evaluating AI output.",
  createdAt: MOCK_TIME,
  version: 1,
  questions: [
    {
      id: "question-001",
      kind: "single_choice",
      prompt: "What is the best first step when an AI gives a surprising factual claim?",
      choices: [
        { id: "choice-a", text: "Share it immediately" },
        { id: "choice-b", text: "Verify it with reliable sources" },
        { id: "choice-c", text: "Assume detailed answers are accurate" },
      ],
      correctChoiceId: "choice-b",
      explanation: "AI output can be incorrect, so important claims should be checked against reliable evidence.",
      topic: "verification",
      difficulty: "beginner",
      category: "verification_strategy",
    },
  ],
} satisfies Quiz;

/** Preferred browser fixture: contains no answer keys, explanations, or provenance. */
export const mockStudentQuiz: StudentQuiz = toStudentQuiz(mockQuiz);

export const mockCompetitionMatch = {
  id: "match-001",
  status: "in_progress",
  competitors: [
    { id: "human-001", displayName: "You", kind: "human", score: 1 },
    { id: "ai-001", displayName: "AI Challenger", kind: "ai", score: 1 },
  ],
  rounds: [
    {
      id: "round-001",
      prompt: "Name one reason to check an AI answer's sources.",
      answers: [
        {
          competitorId: "human-001",
          answer: "The answer may contain a confident factual error.",
          isCorrect: true,
          submittedAt: MOCK_TIME,
        },
      ],
    },
  ],
  currentRound: 1,
} satisfies CompetitionMatch;

export const mockFactCheckResult = {
  id: "fact-check-001",
  input: "This is placeholder content for interface development.",
  claims: [
    {
      id: "claim-001",
      claim: "This fixture represents a completed fact-check state.",
      verdict: "insufficient_evidence",
      confidence: 0,
      reasoning: "Mock fixtures do not perform research and must not be presented as real fact-checks.",
      evidence: [],
    },
  ],
  sources: [],
  checkedAt: MOCK_TIME,
  howToVerify: ["Find a primary source and compare it with an independent source."],
} satisfies FactCheckResult;

export const mockPersonalizedFeedback = {
  learnerId: "learner-demo",
  summary: "You consistently pause to verify unfamiliar claims.",
  strengths: ["Recognizing when a claim needs evidence"],
  growthAreas: ["Comparing evidence from independent sources"],
  recommendations: [
    {
      topic: "source evaluation",
      action: "Compare one primary source with one independent secondary source.",
      rationale: "This helps reveal missing context and unsupported conclusions.",
      priority: "high",
    },
  ],
  generatedAt: MOCK_TIME,
} satisfies PersonalizedFeedback;
