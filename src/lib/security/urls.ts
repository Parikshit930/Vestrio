/**
 * URL and redirect safety utilities (OWASP ASVS open-redirect & XSS defense).
 */

/**
 * Validates that a redirect target is a strict same-origin relative path.
 * Blocks protocol-relative (`//evil.com`), backslash tricks (`/\evil.com`),
 * absolute URLs (`https://evil.com`), and control characters.
 */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 512) return fallback;
  // Reject control chars, backslashes, or protocol prefixes
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) return fallback;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  try {
    const parsed = new URL(trimmed, "https://vestrio.local");
    if (parsed.origin !== "https://vestrio.local") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Ensures an external user-provided URL uses HTTPS only.
 * Rejects javascript:, data:, vbscript:, http:, file:, and malformed URLs.
 */
export function isSafeHttpsUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 500) return false;
  if (/[\x00-\x1f\x7f\s]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function normalizeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return isSafeHttpsUrl(trimmed) ? trimmed : null;
}

/**
 * Validates GitHub profile URLs strictly.
 */
export function isSafeGithubUrl(raw: string): boolean {
  if (!isSafeHttpsUrl(raw)) return false;
  const parsed = new URL(raw.trim());
  return parsed.hostname === "github.com" || parsed.hostname === "www.github.com";
}

/**
 * Validates LinkedIn profile URLs strictly.
 */
export function isSafeLinkedinUrl(raw: string): boolean {
  if (!isSafeHttpsUrl(raw)) return false;
  const parsed = new URL(raw.trim());
  return parsed.hostname === "linkedin.com" || parsed.hostname === "www.linkedin.com";
}
