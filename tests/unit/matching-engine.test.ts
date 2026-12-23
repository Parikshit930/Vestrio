import { describe, expect, it } from "vitest";
import { computeDeterministicMatch } from "@/lib/matching/engine";

describe("Deterministic Explainable Matching Engine", () => {
  it("computes 100% score when startup and builder align across all factors", () => {
    const result = computeDeterministicMatch(
      {
        id: "s1",
        requiredSkills: ["TypeScript", "Next.js", "PostgreSQL"],
        industry: "FinTech",
        expectedHoursPerWeek: 15,
        workArrangement: "remote",
        compensationModel: "equity",
        requiredExperience: "intermediate",
      },
      {
        id: "b1",
        skills: ["typescript", "next.js", "postgresql", "Tailwind"],
        preferredIndustries: ["FinTech"],
        interests: ["Payments"],
        availabilityHoursPerWeek: 20,
        workArrangement: "remote",
        compensationPreference: "equity",
        experienceLevel: "advanced",
      },
    );

    expect(result.algorithmVersion).toBe("deterministic-v1");
    expect(result.score).toBe(100);
    expect(result.matchingSkills).toEqual(["TypeScript", "Next.js", "PostgreSQL"]);
    expect(result.missingSkills).toEqual([]);
    expect(result.sharedInterests).toEqual(["FinTech"]);
    expect(result.reasons.length).toBeGreaterThanOrEqual(3);
    expect(result.disclaimer).toContain("do not guarantee");
  });

  it("identifies missing skills and penalizes incompatible work arrangement and compensation", () => {
    const result = computeDeterministicMatch(
      {
        id: "s2",
        requiredSkills: ["Python", "Machine Learning", "Docker"],
        industry: "HealthTech",
        expectedHoursPerWeek: 30,
        workArrangement: "onsite",
        compensationModel: "paid",
      },
      {
        id: "b2",
        skills: ["Python"],
        preferredIndustries: ["EdTech"],
        interests: [],
        availabilityHoursPerWeek: 10,
        workArrangement: "remote",
        compensationPreference: "volunteer",
        experienceLevel: "beginner",
      },
    );

    expect(result.matchingSkills).toEqual(["Python"]);
    expect(result.missingSkills).toEqual(["Machine Learning", "Docker"]);
    expect(result.skillScore).toBeCloseTo(33.33, 1);
    expect(result.arrangementScore).toBe(25);
    expect(result.compensationScore).toBe(30);
    expect(result.score).toBeLessThan(50);
  });

  it("handles empty required skills gracefully without NaN", () => {
    const result = computeDeterministicMatch(
      {
        id: "s3",
        requiredSkills: [],
        industry: "AgriTech",
        expectedHoursPerWeek: null,
        workArrangement: "flexible",
        compensationModel: "undecided",
      },
      {
        id: "b3",
        skills: [],
        preferredIndustries: [],
        interests: [],
        availabilityHoursPerWeek: null,
        workArrangement: "remote",
        compensationPreference: "equity",
        experienceLevel: null,
      },
    );

    expect(Number.isFinite(result.score)).toBe(true);
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});
