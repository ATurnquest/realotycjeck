import type { EntityId, IsoDateTime } from "./common.js";
import type { EvidenceSource } from "./web.js";

export type FactCheckVerdict =
  | "supported"
  | "contradicted"
  | "mixed"
  | "insufficient_evidence";

export interface EvidenceReference {
  readonly sourceId: EntityId;
  readonly excerpt: string;
  readonly supportsClaim: boolean;
}

export interface CheckedClaim {
  readonly id: EntityId;
  readonly claim: string;
  readonly verdict: FactCheckVerdict;
  readonly confidence: number;
  readonly reasoning: string;
  readonly evidence: readonly EvidenceReference[];
}

export interface FactCheckResult {
  readonly id: EntityId;
  readonly input: string;
  readonly claims: readonly CheckedClaim[];
  readonly sources: readonly EvidenceSource[];
  readonly checkedAt: IsoDateTime;
  readonly howToVerify: readonly string[];
}
