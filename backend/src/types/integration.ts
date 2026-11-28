import type { IsoDateTime } from "./common.js";

export interface PublishedClassroom {
  readonly code: string;
  readonly quizId: string;
  readonly educatorId: string;
  readonly topic: string;
  readonly difficulty: string;
  readonly questionCount: number;
  readonly createdAt: IsoDateTime;
}

export type PublicClassroom = Omit<PublishedClassroom, "educatorId">;
