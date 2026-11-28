import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { battleProof, callRealityCheck, requireBattleProof } from "@/lib/realitycheck.server";

const id = z.string().trim().min(1).max(200);
const classroomInput = z.object({
  topic: z.string().trim().min(2).max(100),
  difficulty: z.enum(["Easy", "Medium", "Hard", "Mixed"]),
  count: z.number().int().min(1).max(12),
});
const sessionQuestion = z.object({ sessionId: id, questionId: id });

const DIFFICULTY = {
  Easy: "beginner",
  Medium: "intermediate",
  Hard: "advanced",
  Mixed: "intermediate",
};

function generation(data) {
  return {
    topic: data.topic === "Mixed" ? "AI misinformation and online verification" : data.topic,
    difficulty: DIFFICULTY[data.difficulty],
    questionCount: data.count,
    targetAudience: "secondary and post-secondary students",
    categories: data.topic === "Images & video"
      ? ["image_detection", "verification_strategy"]
      : ["fact_checking", "verification_strategy"],
  };
}

export const createLiveClassroom = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(classroomInput)
  .handler(({ data, context }) => callRealityCheck("/v1/classrooms", {
    method: "POST",
    body: { ...generation(data), educatorId: context.user.id },
  }));

export const joinLiveClassroom = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z2-9]{6}$/u) }))
  .handler(({ data }) => callRealityCheck("/v1/classrooms/join", {
    method: "POST",
    body: data,
  }));

export const createLiveBattle = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ count: z.number().int().min(1).max(8).default(6) }))
  .handler(async ({ data, context }) => {
    const started = await callRealityCheck("/v1/battles", {
      method: "POST",
      body: {
        ...generation({ topic: "Images & video", difficulty: "Medium", count: data.count }),
        learnerId: context.user.id,
      },
    });
    return { ...started, proof: await battleProof(started.sessionId, context.user.id) };
  });

export const submitLiveAnswer = createServerFn({ method: "POST" })
  .validator(sessionQuestion.extend({
    choiceId: id.optional(),
    abstained: z.boolean().optional(),
    confidence: z.number().min(0).max(1).optional(),
  }))
  .handler(({ data }) => {
    const { sessionId, ...answer } = data;
    return callRealityCheck(`/v1/sessions/${encodeURIComponent(sessionId)}/answers`, {
      method: "POST",
      body: answer,
    });
  });

export const challengeLiveAI = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(sessionQuestion.extend({ proof: z.string().regex(/^[0-9a-f]{64}$/u) }))
  .handler(async ({ data, context }) => {
    await requireBattleProof(data.sessionId, context.user.id, data.proof);
    return callRealityCheck(
      `/v1/sessions/${encodeURIComponent(data.sessionId)}/challenge`,
      { method: "POST", body: { questionId: data.questionId } },
    );
  });

export const getLiveResults = createServerFn({ method: "GET" })
  .validator(z.object({ sessionId: id }))
  .handler(({ data }) => callRealityCheck(
    `/v1/sessions/${encodeURIComponent(data.sessionId)}/results`,
  ));

export const getLiveFeedback = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: id, proof: z.string().regex(/^[0-9a-f]{64}$/u) }))
  .handler(async ({ data, context }) => {
    await requireBattleProof(data.sessionId, context.user.id, data.proof);
    return callRealityCheck(`/v1/sessions/${encodeURIComponent(data.sessionId)}/feedback`);
  });

export const researchLiveEvidence = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ statement: z.string().trim().min(3).max(2_000) }))
  .handler(({ data }) => callRealityCheck("/v1/evidence", { method: "POST", body: data }));
