import { z } from "zod";
import { isSafeGithubUrl, isSafeHttpsUrl, isSafeLinkedinUrl } from "@/lib/security/urls";

function preprocessOptionalUrl(raw: unknown): unknown {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") return raw;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Auto-prepend https:// only for bare hostnames (no scheme, no control chars)
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !trimmed.startsWith("//") && trimmed.includes(".")) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export const optionalHttpsUrl = z.preprocess(
  preprocessOptionalUrl,
  z.string().max(500).refine(isSafeHttpsUrl, "Must be a valid https:// URL").nullable().optional(),
).transform((v) => v ?? null);

const optionalGithubUrl = z.preprocess(
  preprocessOptionalUrl,
  z.string().max(500).refine(isSafeGithubUrl, "Must be a valid github.com URL").nullable().optional(),
).transform((v) => v ?? null);

const optionalLinkedinUrl = z.preprocess(
  preprocessOptionalUrl,
  z.string().max(500).refine(isSafeLinkedinUrl, "Must be a valid linkedin.com URL").nullable().optional(),
).transform((v) => v ?? null);

export const userIntentSchema = z.enum(["founder", "builder", "both"]);
export const experienceLevelSchema = z.enum(["beginner", "intermediate", "advanced", "lead", "executive"]);
export const workArrangementSchema = z.enum(["remote", "hybrid", "onsite", "flexible"]);
export const compensationModelSchema = z.enum([
  "equity",
  "paid",
  "stipend",
  "hybrid_paid_equity",
  "volunteer",
  "undecided",
]);
export const profileVisibilitySchema = z.enum(["public", "members_only", "private"]);
export const startupStageSchema = z.enum([
  "idea",
  "validation",
  "prototype",
  "mvp",
  "early_traction",
  "growth",
]);
export const startupVisibilitySchema = z.enum(["public", "members_only", "unlisted", "private"]);
export const startupStatusSchema = z.enum(["draft", "published", "paused", "archived"]);
export const taskStatusSchema = z.enum(["backlog", "todo", "in_progress", "in_review", "completed"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const reportCategorySchema = z.enum([
  "spam",
  "harassment",
  "impersonation",
  "fraud_scam",
  "intellectual_property",
  "unlawful_content",
  "privacy_violation",
  "safety_concern",
  "other",
]);
export const privacyRequestTypeSchema = z.enum([
  "access",
  "export",
  "correction",
  "withdrawal",
  "erasure",
  "grievance",
]);

export const INDUSTRIES = [
  "SaaS & Developer Tools",
  "FinTech",
  "HealthTech",
  "EdTech",
  "AI & Data Infrastructure",
  "Climate & Sustainability",
  "E-Commerce & D2C",
  "AgriTech",
  "Logistics & Mobility",
  "Cybersecurity",
  "Creator Economy",
  "DeepTech & Hardware",
  "Social Impact",
  "Other",
] as const;

export const onboardingSchema = z.object({
  intent: userIntentSchema,
  age18Confirmed: z.literal(true, { message: "You must confirm you are 18 years or older to join." }),
  fullName: z.string().trim().min(2, "Please enter your name.").max(120),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,32}$/, "Use 3–32 lowercase letters, numbers, or underscores."),
  headline: z.string().trim().max(180).optional().default(""),
  bio: z.string().trim().max(2000).optional().default(""),
  experienceLevel: experienceLevelSchema.nullable().optional(),
  portfolioUrl: optionalHttpsUrl,
  githubUrl: optionalGithubUrl,
  linkedinUrl: optionalLinkedinUrl,
  skillSlugs: z.array(z.string().trim().max(64)).max(20).optional().default([]),
  interests: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  preferredIndustries: z.array(z.string().trim().min(1).max(64)).max(15).optional().default([]),
  availabilityHoursPerWeek: z.number().int().min(1).max(80).nullable().optional(),
  preferredTimezone: z.string().trim().max(64).optional().default("Asia/Kolkata"),
  workArrangement: workArrangementSchema.nullable().optional(),
  compensationPreference: compensationModelSchema.nullable().optional(),
  preferredLanguage: z.string().trim().max(16).optional().default("en"),
  cityRegion: z.string().trim().max(100).nullable().optional(),
  visibility: profileVisibilitySchema.optional().default("members_only"),
  marketingOptIn: z.boolean().optional().default(false),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,32}$/, "Use 3–32 lowercase letters, numbers, or underscores.")
    .optional(),
  headline: z.string().trim().max(180).optional(),
  bio: z.string().trim().max(2000).optional(),
  intent: userIntentSchema.nullable().optional(),
  experienceLevel: experienceLevelSchema.nullable().optional(),
  portfolioUrl: optionalHttpsUrl,
  githubUrl: optionalGithubUrl,
  linkedinUrl: optionalLinkedinUrl,
  interests: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  preferredIndustries: z.array(z.string().trim().min(1).max(64)).max(15).optional(),
  availabilityHoursPerWeek: z.number().int().min(1).max(80).nullable().optional(),
  preferredTimezone: z.string().trim().max(64).optional(),
  workArrangement: workArrangementSchema.nullable().optional(),
  compensationPreference: compensationModelSchema.nullable().optional(),
  preferredLanguage: z.string().trim().max(16).optional(),
  cityRegion: z.string().trim().max(100).nullable().optional(),
  visibility: profileVisibilitySchema.optional(),
  skillSlugs: z.array(z.string().trim().max(64)).max(20).optional(),
});

export const startupCreateSchema = z.object({
  name: z.string().trim().min(2, "Startup name must be at least 2 characters.").max(100),
  oneLineIdea: z.string().trim().min(10, "Describe your idea in at least 10 characters.").max(220),
  industry: z.string().trim().min(2).max(64),
  productCategory: z.string().trim().max(64).optional().default(""),
  stage: startupStageSchema.default("idea"),
  requiredSkills: z.array(z.string().trim().min(1).max(64)).max(25).optional().default([]),
  expectedHoursPerWeek: z.number().int().min(1).max(80).nullable().optional(),
  workArrangement: workArrangementSchema.default("remote"),
  locationText: z.string().trim().max(100).nullable().optional(),
  timezone: z.string().trim().max(64).optional().default("Asia/Kolkata"),
  compensationModel: compensationModelSchema.default("equity"),
  visibility: startupVisibilitySchema.default("private"),
  isDetailsPublic: z.boolean().default(false),
  status: startupStatusSchema.default("draft"),
  problemStatement: z.string().trim().max(4000).optional().default(""),
  proposedSolution: z.string().trim().max(4000).optional().default(""),
  targetAudience: z.string().trim().max(1500).optional().default(""),
  longTermVision: z.string().trim().max(3000).optional().default(""),
  applicationRequirements: z.string().trim().max(2000).optional().default(""),
});

export const startupUpdateSchema = z.object({
  name: z.string().trim().min(2, "Startup name must be at least 2 characters.").max(100).optional(),
  oneLineIdea: z.string().trim().min(10, "Describe your idea in at least 10 characters.").max(220).optional(),
  industry: z.string().trim().min(2).max(64).optional(),
  productCategory: z.string().trim().max(64).optional(),
  stage: startupStageSchema.optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(64)).max(25).optional(),
  expectedHoursPerWeek: z.number().int().min(1).max(80).nullable().optional(),
  workArrangement: workArrangementSchema.optional(),
  locationText: z.string().trim().max(100).nullable().optional(),
  timezone: z.string().trim().max(64).optional(),
  compensationModel: compensationModelSchema.optional(),
  visibility: startupVisibilitySchema.optional(),
  isDetailsPublic: z.boolean().optional(),
  status: startupStatusSchema.optional(),
  problemStatement: z.string().trim().max(4000).optional(),
  proposedSolution: z.string().trim().max(4000).optional(),
  targetAudience: z.string().trim().max(1500).optional(),
  longTermVision: z.string().trim().max(3000).optional(),
  applicationRequirements: z.string().trim().max(2000).optional(),
});

export const startupPositionSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).optional().default(""),
  roleType: z.string().trim().min(2).max(64),
  requiredSkills: z.array(z.string().trim().min(1).max(64)).max(20).optional().default([]),
  experienceLevel: experienceLevelSchema.default("intermediate"),
  openingsCount: z.number().int().min(1).max(50).default(1),
  expectedHoursPerWeek: z.number().int().min(1).max(80).nullable().optional(),
  compensationModel: compensationModelSchema.default("equity"),
  isOpen: z.boolean().optional().default(true),
});

export const applicationCreateSchema = z.object({
  startupId: z.string().uuid(),
  positionId: z.string().uuid().nullable().optional(),
  pitch: z.string().trim().min(10, "Please share a short pitch (at least 10 characters).").max(2500),
  relevantUrl: optionalHttpsUrl,
  availabilityHoursPerWeek: z.number().int().min(1).max(80).nullable().optional(),
});

export const applicationDecisionSchema = z.object({
  status: z.enum(["shortlisted", "accepted", "rejected"]),
  founderNote: z.string().trim().max(1000).optional().default(""),
});

export const connectionRequestSchema = z.object({
  recipientId: z.string().uuid(),
  startupId: z.string().uuid().nullable().optional(),
  requestType: z.enum(["connection", "startup_invite"]).default("connection"),
  message: z.string().trim().max(1000).optional().default(""),
});

export const connectionRespondSchema = z.object({
  status: z.enum(["accepted", "rejected", "withdrawn", "blocked"]),
});

export const conversationCreateSchema = z.object({
  recipientId: z.string().uuid(),
});

export const messageCreateSchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().trim().min(1, "Message cannot be empty.").max(4000),
});

export const workspaceCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional().default(""),
  startupId: z.string().uuid().nullable().optional(),
  meetingUrl: optionalHttpsUrl,
});

export const taskCreateSchema = z.object({
  workspaceId: z.string().uuid(),
  milestoneId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(3000).optional().default(""),
  status: taskStatusSchema.default("todo"),
  priority: taskPrioritySchema.default("medium"),
  assigneeId: z.string().uuid().nullable().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const taskUpdateSchema = taskCreateSchema.omit({ workspaceId: true }).partial();

export const milestoneCreateSchema = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(2000).optional().default(""),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const announcementCreateSchema = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  body: z.string().trim().min(2).max(3000),
  isPinned: z.boolean().optional().default(false),
});

export const reportCreateSchema = z.object({
  targetType: z.enum(["profile", "startup", "message", "workspace", "other"]),
  targetId: z.string().uuid().nullable().optional(),
  category: reportCategorySchema,
  description: z.string().trim().min(10, "Please provide at least 10 characters of context.").max(3000),
  evidenceNote: z.string().trim().max(1000).optional().default(""),
});

export const blockUserSchema = z.object({
  blockedId: z.string().uuid(),
  reason: z.string().trim().max(500).optional().default(""),
});

export const privacyRequestCreateSchema = z.object({
  requestType: privacyRequestTypeSchema,
  description: z.string().trim().min(10, "Please describe your request.").max(3000),
});

export const accountDeletionRequestSchema = z.object({
  reason: z.string().trim().max(1000).optional().default(""),
  confirmPhrase: z.literal("DELETE MY ACCOUNT", {
    message: "Type DELETE MY ACCOUNT exactly to confirm.",
  }),
});

export const adminModerationActionSchema = z.object({
  reportId: z.string().uuid().nullable().optional(),
  targetUserId: z.string().uuid().nullable().optional(),
  targetStartupId: z.string().uuid().nullable().optional(),
  actionType: z.enum([
    "warn",
    "suspend_user",
    "ban_user",
    "restore_user",
    "remove_startup",
    "restore_startup",
    "dismiss_report",
    "escalate",
  ]),
  reason: z.string().trim().min(5).max(2000),
  evidencePreserved: z.boolean().optional().default(false),
});
