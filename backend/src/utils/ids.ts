import { randomUUID } from "node:crypto";

export interface RuntimeContext {
  readonly now: () => Date;
  readonly id: () => string;
}

export const systemRuntime: RuntimeContext = {
  now: () => new Date(),
  id: () => randomUUID(),
};
