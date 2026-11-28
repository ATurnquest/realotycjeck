import { secrets } from "base44:runtime";

export async function callRealityCheck(path, { method = "GET", body } = {}) {
  const [baseUrl, token] = await Promise.all([
    secrets.get("REALITYCHECK_BACKEND_URL"),
    secrets.get("REALITYCHECK_BACKEND_TOKEN"),
  ]);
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
