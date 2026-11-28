import { AppError } from "../errors/app-error.js";
import type { EvidenceSource } from "../types/web.js";
import { isIP } from "node:net";

function isPrivateIpv4(hostname: string): boolean {
  const octets = hostname.split(".").map(Number);
  const first = octets[0];
  const second = octets[1];
  if (first === undefined || second === undefined) return false;
  return (
    first === 10 ||
    first === 127 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    first === 0
  );
}

export function requirePublicHttpUrl(value: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "A valid source URL is required",
      statusCode: 400,
    });
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Only HTTP and HTTPS source URLs are allowed",
      statusCode: 400,
    });
  }
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const ipVersion = isIP(hostname);
  if (
    parsed.username ||
    parsed.password ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    (ipVersion === 4 && isPrivateIpv4(hostname)) ||
    (ipVersion === 6 && (hostname === "::1" || hostname.startsWith("fc") || hostname.startsWith("fd") || hostname.startsWith("fe80:")))
  ) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Source URL must reference a public host",
      statusCode: 400,
    });
  }
  return parsed;
}

export function canonicalUrl(value: string): string {
  const url = requirePublicHttpUrl(value);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
  }
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/$/, "");
  return url.toString();
}

export function deduplicateSources(
  sources: readonly EvidenceSource[],
  limit = sources.length,
): EvidenceSource[] {
  const seen = new Set<string>();
  const unique: EvidenceSource[] = [];
  for (const source of sources) {
    const key = canonicalUrl(source.url);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(source);
    if (unique.length >= limit) break;
  }
  return unique;
}
