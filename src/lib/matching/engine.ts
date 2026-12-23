/**
 * VESTRIO Explainable Deterministic Matching Engine (v1)
 * - Zero external AI API calls required.
 * - Zero protected or sensitive personal characteristics used.
 * - Pluggable MatchingProvider interface allows future optional LLM matching
 *   without coupling core business logic.
 */

export interface MatchingStartupInput {
  id: string;
  requiredSkills: string[];
  industry: string;
  expectedHoursPerWeek: number | null;
  workArrangement: string | null;
  compensationModel: string | null;
  requiredExperience?: string | null;
}

export interface MatchingBuilderInput {
  id: string;
  skills: string[];
  preferredIndustries: string[];
  interests: string[];
  availabilityHoursPerWeek: number | null;
  workArrangement: string | null;
  compensationPreference: string | null;
  experienceLevel: string | null;
}

export interface MatchBreakdown {
  algorithmVersion: string;
  score: number; // 0..100
  skillScore: number; // 0..100
  availabilityScore: number; // 0..100
  interestScore: number; // 0..100
  arrangementScore: number; // 0..100
  compensationScore: number; // 0..100
  experienceScore: number; // 0..100
  matchingSkills: string[];
  missingSkills: string[];
  sharedInterests: string[];
  reasons: string[];
  disclaimer: string;
}

export interface MatchingProvider {
  readonly version: string;
  compute(startup: MatchingStartupInput, builder: MatchingBuilderInput): MatchBreakdown;
}

export interface MatchingWeights {
  skills: number;
  availability: number;
  interests: number;
  arrangement: number;
  compensation: number;
  experience: number;
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  skills: 0.4,
  availability: 0.18,
  interests: 0.14,
  arrangement: 0.1,
  compensation: 0.1,
  experience: 0.08,
};

const EXPERIENCE_RANK: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  lead: 4,
  executive: 5,
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n * 100) / 100));
}

export function computeDeterministicMatch(
  startup: MatchingStartupInput,
  builder: MatchingBuilderInput,
  weights: MatchingWeights = DEFAULT_MATCHING_WEIGHTS,
): MatchBreakdown {
  const reqSkillsMap = new Map<string, string>();
  for (const s of startup.requiredSkills) {
    const k = normalizeToken(s);
    if (k) reqSkillsMap.set(k, s.trim());
  }

  const builderSkillsSet = new Set(builder.skills.map(normalizeToken).filter(Boolean));

  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const [key, display] of reqSkillsMap.entries()) {
    if (builderSkillsSet.has(key)) matchingSkills.push(display);
    else missingSkills.push(display);
  }

  // Skill score
  const skillScore =
    reqSkillsMap.size === 0 ? 50 : clamp((matchingSkills.length / reqSkillsMap.size) * 100);

  // Availability score
  let availabilityScore = 60;
  if (startup.expectedHoursPerWeek !== null && builder.availabilityHoursPerWeek !== null) {
    const ratio = builder.availabilityHoursPerWeek / Math.max(1, startup.expectedHoursPerWeek);
    if (ratio >= 1) availabilityScore = 100;
    else if (ratio >= 0.75) availabilityScore = 82;
    else if (ratio >= 0.5) availabilityScore = 62;
    else availabilityScore = clamp(ratio * 100);
  }

  // Industry / interest alignment
  const startupIndustry = normalizeToken(startup.industry);
  const builderIndustries = builder.preferredIndustries.map(normalizeToken).filter(Boolean);
  const builderInterests = builder.interests.map(normalizeToken).filter(Boolean);
  const sharedInterests: string[] = [];

  let interestScore = 40;
  if (startupIndustry && builderIndustries.includes(startupIndustry)) {
    interestScore = 100;
    sharedInterests.push(startup.industry);
  } else if (startupIndustry && builderInterests.some((i) => i.includes(startupIndustry) || startupIndustry.includes(i))) {
    interestScore = 80;
    sharedInterests.push(startup.industry);
  } else if (builderIndustries.length === 0 && builderInterests.length === 0) {
    interestScore = 50;
  }

  // Work arrangement score
  let arrangementScore = 55;
  if (startup.workArrangement && builder.workArrangement) {
    if (startup.workArrangement === builder.workArrangement) arrangementScore = 100;
    else if (startup.workArrangement === "flexible" || builder.workArrangement === "flexible") {
      arrangementScore = 90;
    } else if (
      (startup.workArrangement === "remote" && builder.workArrangement === "hybrid") ||
      (startup.workArrangement === "hybrid" && builder.workArrangement === "remote")
    ) {
      arrangementScore = 70;
    } else {
      arrangementScore = 25;
    }
  }

  // Compensation compatibility
  let compensationScore = 55;
  if (startup.compensationModel && builder.compensationPreference) {
    const s = startup.compensationModel;
    const b = builder.compensationPreference;
    if (s === b) compensationScore = 100;
    else if (s === "undecided" || b === "undecided") compensationScore = 75;
    else if (s === "hybrid_paid_equity" || b === "hybrid_paid_equity") compensationScore = 85;
    else if ((s === "paid" && b === "stipend") || (s === "stipend" && b === "paid")) {
      compensationScore = 75;
    } else {
      compensationScore = 30;
    }
  }

  // Experience level fit
  let experienceScore = 70;
  if (startup.requiredExperience && builder.experienceLevel) {
    const req = EXPERIENCE_RANK[startup.requiredExperience] ?? 2;
    const actual = EXPERIENCE_RANK[builder.experienceLevel] ?? 2;
    if (actual >= req) experienceScore = 100;
    else if (actual === req - 1) experienceScore = 72;
    else experienceScore = 40;
  }

  const totalWeight =
    weights.skills +
    weights.availability +
    weights.interests +
    weights.arrangement +
    weights.compensation +
    weights.experience;

  const weighted =
    (skillScore * weights.skills +
      availabilityScore * weights.availability +
      interestScore * weights.interests +
      arrangementScore * weights.arrangement +
      compensationScore * weights.compensation +
      experienceScore * weights.experience) /
    Math.max(0.0001, totalWeight);

  const reasons: string[] = [];
  if (matchingSkills.length > 0) {
    reasons.push(
      `Matches ${matchingSkills.length} of ${reqSkillsMap.size} required skill${reqSkillsMap.size === 1 ? "" : "s"} (${matchingSkills.slice(0, 4).join(", ")}).`,
    );
  } else if (reqSkillsMap.size > 0) {
    reasons.push("No direct skill overlap listed yet — consider updating skills to improve match clarity.");
  }
  if (sharedInterests.length > 0) {
    reasons.push(`Shared industry interest in ${sharedInterests.join(", ")}.`);
  }
  if (startup.expectedHoursPerWeek !== null && builder.availabilityHoursPerWeek !== null) {
    reasons.push(
      `Availability: ${builder.availabilityHoursPerWeek} hrs/week vs ${startup.expectedHoursPerWeek} hrs/week expected.`,
    );
  }
  if (arrangementScore >= 90) {
    reasons.push("Work arrangement preferences align well.");
  }
  if (compensationScore >= 85) {
    reasons.push("Compensation expectations are aligned.");
  }

  return {
    algorithmVersion: "deterministic-v1",
    score: clamp(weighted),
    skillScore,
    availabilityScore,
    interestScore,
    arrangementScore,
    compensationScore,
    experienceScore,
    matchingSkills,
    missingSkills,
    sharedInterests,
    reasons,
    disclaimer:
      "Compatibility scores are transparent rule-based indicators to assist discovery and do not guarantee team or startup success.",
  };
}

export class DeterministicMatchingProvider implements MatchingProvider {
  public readonly version = "deterministic-v1";
  compute(startup: MatchingStartupInput, builder: MatchingBuilderInput): MatchBreakdown {
    return computeDeterministicMatch(startup, builder);
  }
}

export const defaultMatchingProvider: MatchingProvider = new DeterministicMatchingProvider();
