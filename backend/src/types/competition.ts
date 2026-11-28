import type { EntityId, IsoDateTime } from "./common.js";

export type CompetitorKind = "human" | "ai";
export type CompetitionStatus = "waiting" | "in_progress" | "completed";

export interface Competitor {
  readonly id: EntityId;
  readonly displayName: string;
  readonly kind: CompetitorKind;
  readonly score: number;
}

export interface CompetitionAnswer {
  readonly competitorId: EntityId;
  readonly answer: string;
  readonly isCorrect: boolean;
  readonly submittedAt: IsoDateTime;
}

export interface CompetitionRound {
  readonly id: EntityId;
  readonly prompt: string;
  readonly answers: readonly CompetitionAnswer[];
}

export interface CompetitionMatch {
  readonly id: EntityId;
  readonly status: CompetitionStatus;
  readonly competitors: readonly Competitor[];
  readonly rounds: readonly CompetitionRound[];
  readonly currentRound: number;
}

export interface AIChallengeAnswer {
  readonly selectedChoiceId: EntityId;
  readonly confidence: number;
  readonly explanation: string;
}

export interface AIChallengeResult extends AIChallengeAnswer {
  readonly sessionId: EntityId;
  readonly questionId: EntityId;
  readonly isCorrect: boolean;
  readonly humanScore: number;
  readonly aiScore: number;
  readonly result: "human_wins" | "ai_wins" | "tie";
  readonly cached: boolean;
}
