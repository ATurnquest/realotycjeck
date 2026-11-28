import { createServer } from "node:http";

import { createBackendApplication } from "../application/create-application.js";
import { readConfig, requireSecret } from "../config/env.js";
import { getSanitizedErrorDiagnostic } from "../errors/diagnostic.js";
import {
  JsonClassroomRepository,
  JsonFileRepositories,
  JsonQuizRepository,
  JsonSessionRepository,
} from "../repositories/json-file.js";
import { ClassroomService } from "../services/classroom/classroom-service.js";
import { createApiHandler } from "./api.js";

const MAX_BODY_BYTES = 1_000_000;

export function createRealityCheckServer() {
  const config = readConfig();
  const serviceToken = requireSecret(config.server.serviceToken, "BACKEND_SERVICE_TOKEN");
  const storage = new JsonFileRepositories(config.server.dataFile);
  const quizzes = new JsonQuizRepository(storage);
  const sessions = new JsonSessionRepository(storage);
  const application = createBackendApplication(config, {
    repositories: {
      quizzes,
      sessions,
      results: storage,
      challengeCache: storage,
    },
    onProviderError: (operation, error) => {
      console.error(JSON.stringify({
        level: "error",
        operation,
        diagnostic: getSanitizedErrorDiagnostic(error, [
          config.gemini.apiKey,
          config.nimble.apiKey,
          serviceToken,
        ]),
      }));
    },
  });
  const classrooms = new ClassroomService(
    application,
    new JsonClassroomRepository(storage),
  );
  const handle = createApiHandler({ application, classrooms, serviceToken, evidenceEnabled: config.webResearch.provider !== "mock" });

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      const body = request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await readJsonBody(request);
      const result = await handle({
        method: request.method ?? "GET",
        pathname: url.pathname,
        ...(request.headers.authorization !== undefined
          ? { authorization: request.headers.authorization }
          : {}),
        ...(body !== undefined ? { body } : {}),
        searchParams: url.searchParams,
      });
      response.writeHead(result.status, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      response.end(JSON.stringify(result.body));
    } catch (error) {
      console.error(JSON.stringify({
        level: "error",
        operation: "http.request",
        diagnostic: getSanitizedErrorDiagnostic(error, [serviceToken]),
      }));
      response.writeHead(400, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      });
      response.end(JSON.stringify({
        error: { code: "VALIDATION_ERROR", message: "Invalid JSON request" },
      }));
    }
  });
}

async function readJsonBody(request: NodeJS.ReadableStream): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk)
      ? chunk
      : typeof chunk === "string"
        ? Buffer.from(chunk)
        : Buffer.from(chunk as Uint8Array);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new Error("Request body is too large");
    chunks.push(buffer);
  }
  if (size === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

if (process.env.NODE_ENV !== "test") {
  const config = readConfig();
  const server = createRealityCheckServer();
  server.listen(config.server.port, config.server.host, () => {
    console.log(JSON.stringify({
      level: "info",
      message: "RealityCheck backend listening",
      host: config.server.host,
      port: config.server.port,
    }));
  });
}
