import { describe, expect, it } from "vitest";
import {
  isSafeGithubUrl,
  isSafeHttpsUrl,
  sanitizeRedirectPath,
} from "@/lib/security/urls";
import { sanitizeFileName, validateUploadFile } from "@/lib/security/uploads";
import { buildCspHeader, generateNonce } from "@/lib/security/headers";
import { redactObject } from "@/lib/security/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("Security Controls Verification", () => {
  describe("Open Redirect & URL Safety", () => {
    it("blocks external, protocol-relative, backslash, and control-char redirects", () => {
      expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard");
      expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard");
      expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard");
      expect(sanitizeRedirectPath("/ok\r\nSet-Cookie: evil=1")).toBe("/dashboard");
      expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
    });

    it("permits valid relative internal paths", () => {
      expect(sanitizeRedirectPath("/startups/new")).toBe("/startups/new");
      expect(sanitizeRedirectPath("/messages?c=abc")).toBe("/messages?c=abc");
    });

    it("enforces HTTPS-only external links and exact hostnames for GitHub", () => {
      expect(isSafeHttpsUrl("http://example.com")).toBe(false);
      expect(isSafeHttpsUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeHttpsUrl("data:text/html,<script>")).toBe(false);
      expect(isSafeHttpsUrl("https://example.com/portfolio")).toBe(true);
      expect(isSafeGithubUrl("https://github.com/octocat")).toBe(true);
      expect(isSafeGithubUrl("https://github.com.evil.com/octocat")).toBe(false);
    });
  });

  describe("File Upload Validation & Magic Bytes", () => {
    it("sanitizes path traversal and null bytes from filenames", () => {
      expect(sanitizeFileName("../../etc/passwd.png")).toBe("passwd.png");
      expect(sanitizeFileName("hello\x00world.pdf")).toBe("helloworld.pdf");
    });

    it("rejects executable and SVG uploads", () => {
      const exeRes = validateUploadFile({
        bucket: "portfolios",
        fileName: "malware.exe",
        mimeType: "application/x-msdownload",
        sizeBytes: 100,
        headerBytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00]),
      });
      expect(exeRes.valid).toBe(false);

      const svgRes = validateUploadFile({
        bucket: "avatars",
        fileName: "xss.svg",
        mimeType: "image/svg+xml",
        sizeBytes: 120,
        headerBytes: new TextEncoder().encode("<svg></svg>"),
      });
      expect(svgRes.valid).toBe(false);
    });

    it("rejects spoofed PNG files whose magic bytes do not match PNG signature", () => {
      const spoof = validateUploadFile({
        bucket: "avatars",
        fileName: "fake.png",
        mimeType: "image/png",
        sizeBytes: 64,
        headerBytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]),
      });
      expect(spoof.valid).toBe(false);
    });

    it("accepts genuine PNG files within size limit", () => {
      const valid = validateUploadFile({
        bucket: "avatars",
        fileName: "avatar.png",
        mimeType: "image/png",
        sizeBytes: 1024,
        headerBytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      });
      expect(valid.valid).toBe(true);
      expect(valid.sanitizedName).toBe("avatar.png");
    });
  });

  describe("CSP Header Hardening", () => {
    it("generates nonce-based CSP without unsafe-eval in production", () => {
      const nonce = generateNonce();
      expect(nonce.length).toBeGreaterThanOrEqual(16);
      const csp = buildCspHeader(nonce, false);
      expect(csp).toContain(`'nonce-${nonce}'`);
      expect(csp).not.toContain("'unsafe-eval'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("upgrade-insecure-requests");
    });
  });

  describe("Log Redaction", () => {
    it("redacts secrets, tokens, emails, and private message bodies", () => {
      const redacted = redactObject({
        userId: "u1",
        accessToken: "super-secret-jwt",
        supabase_service_role_key: "test-redacted-key-sample",
        body: "private message text",
        email: "user@example.com",
        safeField: "ok",
      }) as Record<string, unknown>;

      expect(redacted.accessToken).toBe("[REDACTED]");
      expect(redacted.supabase_service_role_key).toBe("[REDACTED]");
      expect(redacted.body).toBe("[REDACTED]");
      expect(redacted.email).toBe("[REDACTED]");
      expect(redacted.userId).toBe("u1");
      expect(redacted.safeField).toBe("ok");
    });
  });

  describe("Rate Limiter", () => {
    it("enforces configured limit inside window", async () => {
      const key = `test-rl-${Date.now()}`;
      const r1 = await checkRateLimit({ key, limit: 2, windowSeconds: 30 });
      const r2 = await checkRateLimit({ key, limit: 2, windowSeconds: 30 });
      const r3 = await checkRateLimit({ key, limit: 2, windowSeconds: 30 });
      expect(r1.allowed).toBe(true);
      expect(r2.allowed).toBe(true);
      expect(r3.allowed).toBe(false);
    });
  });
});
