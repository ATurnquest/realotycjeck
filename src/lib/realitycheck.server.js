import { createHmac, timingSafeEqual } from "node:crypto";
import { secrets } from "base44:runtime";

// Local Vite runs in workerd, not the Node process hosting the AI backend.
// Wrangler loads .dev.vars as private Worker bindings; nodejs_compat exposes
// these to process.env. Never read local credentials in a browser module.
async function backendConfig() {
  if (import.meta.env.DEV) {
    const baseUrl = process.env.REALITYCHECK_BACKEND_URL;
    const token = process.env.REALITYCHECK_BACKEND_TOKEN;
    if (baseUrl && token) return [baseUrl, token];
  }
  return Promise.all([
    secrets.get("REALITYCHECK_BACKEND_URL"),
    secrets.get("REALITYCHECK_BACKEND_TOKEN"),
  ]);
}


export async function callRealityCheck(path, { method = "GET", body } = {}) {
  const [baseUrl, token] = await backendConfig();
  if (!baseUrl || !token) {
    throw Object.assign(new Error("RealityCheck backend is not configured"), {
      status: 503,
      code: "BACKEND_NOT_CONFIGURED",
    });
  }
  const response = await fetch(`${baseUrl.replace(/\/$/u, "")}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(180_000),
  });
  const payload = await response.json().catch(() => ({
    error: { code: "INVALID_BACKEND_RESPONSE", message: "Backend returned invalid JSON" },
  }));
  if (!response.ok) {
    throw Object.assign(
      new Error(payload?.error?.message || "RealityCheck backend request failed"),
      { status: response.status, code: payload?.error?.code || "BACKEND_ERROR" },
    );
  }
  return payload;
}


export async function battleProof(sessionId, userId) {
  const [, token] = await backendConfig();
  if (!token) throw new Error("RealityCheck backend is not configured");
  return createHmac("sha256", token).update(JSON.stringify(["battle", sessionId, userId])).digest("hex");
}

export async function requireBattleProof(sessionId, userId, proof) {
  const expected = await battleProof(sessionId, userId);
  if (!timingSafeEqual(Buffer.from(proof, "hex"), Buffer.from(expected, "hex"))) {
    throw new Error("This battle belongs to a different session");
  }
}
