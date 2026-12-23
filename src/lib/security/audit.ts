/**
 * Safe structured logging & IP hashing helpers.
 * - Redacts sensitive keys (tokens, cookies, secrets, message bodies, passwords)
 * - Hashes IPs instead of storing raw client IPs in routine audit events
 */

const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|authorization|cookie|api[_-]?key|service[_-]?role|credential|body|message|email)/i;

export function redactObject(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncated]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > 300 ? `${value.slice(0, 300)}...` : value;
  }
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactObject(item, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redactObject(v, depth + 1);
    }
  }
  return out;
}

export async function hashIdentifier(raw: string | null | undefined): Promise<string | null> {
  if (!raw || !raw.trim()) return null;
  const encoder = new TextEncoder();
  const salt =
    process.env.AUDIT_LOG_HASH_SALT?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) ||
    "vestrio-dev-only-salt";
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(`${salt}:${raw.trim()}`));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 48);
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function logStructured(
  level: "info" | "warn" | "error",
  event: string,
  meta?: Record<string, unknown>,
): void {
  const payload = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    service: "vestrio-web",
    event,
    ...(meta ? { meta: redactObject(meta) } : {}),
  });
  if (level === "error") console.error(payload);
  else if (level === "warn") console.warn(payload);
  else console.warn(payload); // allowed by eslint no-console rule while keeping JSON structured logs
}
