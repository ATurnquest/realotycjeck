import { timingSafeEqual } from "node:crypto";

import { z } from "zod";

import type { BackendApplication } from "../application/backend-application.js";
import { AppError } from "../errors/app-error.js";
import { normalizeError, toPublicError } from "../errors/normalize-error.js";
import type { ClassroomService } from "../services/classroom/classroom-service.js";

const idSchema = z.string().trim().min(1).max(200);
const generationSchema = z.object({
  topic: z.string().trim().min(2).max(200),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  questionCount: z.number().int().min(1).max(20),
  targetAudience: z.string().trim().min(2).max(200),
  categories: z.array(z.enum([
    "image_detection",
    "text_detection",
    "fact_checking",
    "verification_strategy",
  ])).min(1).max(4),
});
const classroomSchema = generationSchema.extend({ educatorId: idSchema });
const battleSchema = generationSchema.extend({ learnerId: idSchema.optional() });
const joinSchema = z.object({
  code: z.string().trim().regex(/^[A-Z2-9]{6}$/u),
  learnerId: idSchema.optional(),
});
const answerSchema = z.object({
  questionId: idSchema,
  choiceId: idSchema.optional(),
  abstained: z.boolean().optional(),
  confidence: z.number().min(0).max(1).optional(),
});
const evidenceSchema = z.object({ statement: z.string().trim().min(3).max(2_000) });

export interface ApiRequest {
  readonly method: string;
  readonly pathname: string;
  readonly authorization?: string;
  readonly body?: unknown;
  readonly searchParams?: URLSearchParams;
}

export interface ApiResponse {
  readonly status: number;
  readonly body: unknown;
}

export function createApiHandler(options: {
  application: BackendApplication;
  classrooms: ClassroomService;
  serviceToken: string;
  evidenceEnabled?: boolean;
}) {
  return async (request: ApiRequest): Promise<ApiResponse> => {
    try {
      if (request.pathname === "/health" && request.method === "GET") {
        return { status: 200, body: { ok: true, service: "realitycheck-backend" } };
      }
      authorize(request.authorization, options.serviceToken);

      if (request.pathname === "/v1/classrooms" && request.method === "POST") {
        return { status: 201, body: await options.classrooms.publish(classroomSchema.parse(request.body)) };
      }
      if (request.pathname === "/v1/classrooms/join" && request.method === "POST") {
        const body = joinSchema.parse(request.body);
        return {
          status: 200,
          body: await options.classrooms.join({
            code: body.code,
            ...(body.learnerId !== undefined ? { learnerId: body.learnerId } : {}),
          }),
        };
      }
      if (request.pathname === "/v1/battles" && request.method === "POST") {
        const body = battleSchema.parse(request.body);
        const { learnerId, ...generation } = body;
        return {
          status: 201,
          body: await options.classrooms.createBattle({
            ...generation,
            ...(learnerId !== undefined ? { learnerId } : {}),
          }),
        };
      }
      if (request.pathname === "/v1/evidence" && request.method === "POST") {
        const body = evidenceSchema.parse(request.body);
        if (options.evidenceEnabled === false) {
          throw new AppError({ code: "CONFIGURATION_ERROR", message: "Configure WebRouter or Nimble to investigate live evidence", statusCode: 503 });
        }
        return { status: 200, body: await options.application.researchEvidence(body) };
      }

      const answer = request.pathname.match(/^\/v1\/sessions\/([^/]+)\/answers$/u);
      if (answer && request.method === "POST") {
        const body = answerSchema.parse(request.body);
        return {
          status: 200,
          body: await options.application.submitAnswer({
            sessionId: decodeURIComponent(answer[1] as string),
            questionId: body.questionId,
            ...(body.choiceId !== undefined ? { choiceId: body.choiceId } : {}),
            ...(body.abstained !== undefined ? { abstained: body.abstained } : {}),
            ...(body.confidence !== undefined ? { confidence: body.confidence } : {}),
          }),
        };
      }
      const challenge = request.pathname.match(/^\/v1\/sessions\/([^/]+)\/challenge$/u);
      if (challenge && request.method === "POST") {
        const body = z.object({ questionId: idSchema }).parse(request.body);
        return {
          status: 200,
          body: await options.application.challengeAI({
            sessionId: decodeURIComponent(challenge[1] as string),
            questionId: body.questionId,
          }),
        };
      }
      const results = request.pathname.match(/^\/v1\/sessions\/([^/]+)\/results$/u);
      if (results && request.method === "GET") {
        return {
          status: 200,
          body: await options.application.getQuizResults({
            sessionId: decodeURIComponent(results[1] as string),
          }),
        };
      }
      const feedback = request.pathname.match(/^\/v1\/sessions\/([^/]+)\/feedback$/u);
      if (feedback && request.method === "GET") {
        const learnerId = request.searchParams?.get("learnerId")?.trim();
        return {
          status: 200,
          body: await options.application.getFeedback({
            sessionId: decodeURIComponent(feedback[1] as string),
            ...(learnerId ? { learnerId } : {}),
          }),
        };
      }
      throw new AppError({ code: "NOT_FOUND", message: "Route not found", statusCode: 404 });
    } catch (error) {
      const normalized = error instanceof z.ZodError
        ? new AppError({
            code: "VALIDATION_ERROR",
            message: "Request validation failed",
            statusCode: 400,
            details: { issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) },
          })
        : normalizeError(error);
      return { status: normalized.statusCode, body: toPublicError(normalized) };
    }
  };
}

function authorize(header: string | undefined, expectedToken: string): void {
  const supplied = header?.match(/^Bearer\s+(.+)$/iu)?.[1];
  if (!supplied) throw unauthorized();
  const actual = Buffer.from(supplied);
  const expected = Buffer.from(expectedToken);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw unauthorized();
}

function unauthorized(): AppError {
  return new AppError({
    code: "AUTHENTICATION_ERROR",
    message: "Service authentication failed",
    statusCode: 401,
  });
}
