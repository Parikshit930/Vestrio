import { describe, expect, it } from "vitest";
import {
  accountDeletionRequestSchema,
  onboardingSchema,
  startupCreateSchema,
  reportCreateSchema,
} from "@/lib/validations/schemas";

describe("Zod validation schemas", () => {
  it("rejects onboarding when 18+ eligibility is false", () => {
    const result = onboardingSchema.safeParse({
      intent: "founder",
      age18Confirmed: false,
      fullName: "Test User",
      username: "valid_user",
    });
    expect(result.success).toBe(false);
  });

  it("rejects javascript: or http: URLs in onboarding profile links", () => {
    const badPortfolio = onboardingSchema.safeParse({
      intent: "builder",
      age18Confirmed: true,
      fullName: "Test User",
      username: "valid_user",
      portfolioUrl: "javascript:alert(1)",
    });
    expect(badPortfolio.success).toBe(false);

    const badGithub = onboardingSchema.safeParse({
      intent: "builder",
      age18Confirmed: true,
      fullName: "Test User",
      username: "valid_user",
      githubUrl: "https://evil.com/fake-github",
    });
    expect(badGithub.success).toBe(false);
  });

  it("defaults startup confidential details visibility to private", () => {
    const parsed = startupCreateSchema.parse({
      name: "VentureOne",
      oneLineIdea: "Connecting regional supply chains with transparent pricing.",
      industry: "Logistics & Mobility",
    });
    expect(parsed.visibility).toBe("private");
    expect(parsed.isDetailsPublic).toBe(false);
    expect(parsed.status).toBe("draft");
  });

  it("requires exact confirmation phrase for account deletion", () => {
    expect(
      accountDeletionRequestSchema.safeParse({
        confirmPhrase: "delete my account",
      }).success,
    ).toBe(false);

    expect(
      accountDeletionRequestSchema.safeParse({
        confirmPhrase: "DELETE MY ACCOUNT",
        reason: "Testing deletion flow",
      }).success,
    ).toBe(true);
  });

  it("rejects overly short report descriptions", () => {
    expect(
      reportCreateSchema.safeParse({
        targetType: "startup",
        category: "spam",
        description: "bad",
      }).success,
    ).toBe(false);
  });
});
