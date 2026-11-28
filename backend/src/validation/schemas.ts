import { z } from "zod";

export const quizDifficultySchema = z.enum(["beginner", "intermediate", "advanced"]);
export const quizCategorySchema = z.enum([
  "image_detection",
  "text_detection",
  "fact_checking",
  "verification_strategy",
]);

export const quizGenerationRequestSchema = z.object({
  topic: z.string().trim().min(2).max(200),
  difficulty: quizDifficultySchema,
  questionCount: z.number().int().min(1).max(20),
  targetAudience: z.string().trim().min(2).max(200),
  categories: z.array(quizCategorySchema).min(1).max(4),
});

export const generatedQuizSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(3).max(400),
  questions: z.array(z.object({
    prompt: z.string().trim().min(8).max(1000),
    kind: z.enum(["single_choice", "true_false"]),
    choices: z.array(z.string().trim().min(1).max(400)).min(2).max(6),
    correctChoiceIndex: z.number().int().min(0),
    explanation: z.string().trim().min(10).max(1500),
    topic: z.string().trim().min(2).max(100),
    difficulty: quizDifficultySchema,
    category: quizCategorySchema,
    sourceIds: z.array(z.string().trim().min(1)).max(10),
    authorshipBasis: z.enum([
      "team_created",
      "documented_human",
      "documented_ai",
      "not_applicable",
    ]),
    provenanceNotes: z.string().trim().min(3).max(800),
  })).min(1).max(20),
});

export type GeneratedQuiz = z.infer<typeof generatedQuizSchema>;

export const aiChallengeAnswerSchema = z.object({
  selectedChoiceId: z.string().min(1),
  confidence: z.number().min(0).max(1),
  explanation: z.string().trim().min(1).max(500),
});

export const evidencePlanSchema = z.object({
  centralClaim: z.string().trim().min(3).max(1000),
  queries: z.array(z.string().trim().min(3).max(300)).min(1).max(5),
});

export const evidenceAssessmentSchema = z.object({
  verdict: z.enum(["supported", "contradicted", "mixed", "insufficient_evidence"]),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().trim().min(10).max(2000),
  evidence: z.array(z.object({
    sourceId: z.string().min(1),
    excerpt: z.string().trim().min(1).max(1000),
    supportsClaim: z.boolean(),
  })).max(20),
  howToVerify: z.array(z.string().trim().min(3).max(500)).min(1).max(8),
});

export const generatedFeedbackSchema = z.object({
  summary: z.string().trim().min(5).max(1000),
  strengths: z.array(z.string().trim().min(2).max(300)).max(8),
  growthAreas: z.array(z.string().trim().min(2).max(300)).max(8),
  recommendations: z.array(z.object({
    topic: z.string().trim().min(2).max(100),
    action: z.string().trim().min(3).max(500),
    rationale: z.string().trim().min(3).max(500),
    priority: z.enum(["low", "medium", "high"]),
  })).max(8),
});
