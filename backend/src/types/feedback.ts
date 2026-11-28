import type { EntityId, IsoDateTime } from "./common.js";

export interface TopicMastery {
  readonly topic: string;
  readonly score: number;
  readonly evidenceCount: number;
}

export interface LearnerProfile {
  readonly learnerId: EntityId;
  readonly mastery: readonly TopicMastery[];
}

export interface LearningRecommendation {
  readonly topic: string;
  readonly action: string;
  readonly rationale: string;
  readonly priority: "low" | "medium" | "high";
}

export interface PersonalizedFeedback {
  readonly learnerId: EntityId;
  readonly summary: string;
  readonly strengths: readonly string[];
  readonly growthAreas: readonly string[];
  readonly recommendations: readonly LearningRecommendation[];
  readonly generatedAt: IsoDateTime;
}

export interface FeedbackRequest {
  readonly sessionId: EntityId;
  readonly learnerId?: EntityId;
}
