import { describe, expect, it } from "vitest";
import {
  isSafeGithubUrl,
  isSafeHttpsUrl,
  isSafeLinkedinUrl,
  sanitizeRedirectPath,
} from "@/lib/security/urls";

describe("URL & open-redirect security guards", () => {
  it("allows strictly same-origin relative redirects", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/messages?c=abc#top")).toBe("/messages?c=abc#top");
  });

  it("blocks open-redirect attacks (external, protocol-relative, backslash)", () => {
    expect(sanitizeRedirectPath("https://evil.example/phish", "/")).toBe("/");
    expect(sanitizeRedirectPath("//evil.example/phish", "/")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.example", "/")).toBe("/");
    expect(sanitizeRedirectPath("javascript:alert(1)", "/")).toBe("/");
  });

  it("enforces HTTPS only on external user URLs", () => {
    expect(isSafeHttpsUrl("https://vestrio.app")).toBe(true);
    expect(isSafeHttpsUrl("http://vestrio.app")).toBe(false);
    expect(isSafeHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpsUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });

  it("validates GitHub and LinkedIn domains strictly", () => {
    expect(isSafeGithubUrl("https://github.com/Parikshit930")).toBe(true);
    expect(isSafeGithubUrl("https://evil-github.com/Parikshit930")).toBe(false);
    expect(isSafeLinkedinUrl("https://www.linkedin.com/in/founder")).toBe(true);
    expect(isSafeLinkedinUrl("https://linkedin.evil.com/in/founder")).toBe(false);
  });
});
