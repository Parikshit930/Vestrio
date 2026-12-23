export type AppRole = "user" | "moderator" | "support" | "admin" | "super_admin";
export type UserIntent = "founder" | "builder" | "both";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced" | "lead" | "executive";
export type WorkArrangement = "remote" | "hybrid" | "onsite" | "flexible";
export type CompensationModel =
  | "equity"
  | "paid"
  | "stipend"
  | "hybrid_paid_equity"
  | "volunteer"
  | "undecided";
export type ProfileVisibility = "public" | "members_only" | "private";
export type StartupStage = "idea" | "validation" | "prototype" | "mvp" | "early_traction" | "growth";
export type StartupVisibility = "public" | "members_only" | "unlisted" | "private";
export type StartupStatus = "draft" | "published" | "paused" | "archived" | "removed";
export type ApplicationStatus = "pending" | "shortlisted" | "accepted" | "rejected" | "withdrawn";
export type ConnectionStatus = "pending" | "accepted" | "rejected" | "withdrawn" | "blocked";
export type WorkspaceRole = "owner" | "admin" | "member";
export type TaskStatus = "backlog" | "todo" | "in_progress" | "in_review" | "completed";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface ProfileRow {
  id: string;
  username: string | null;
  full_name: string;
  avatar_url: string | null;
  headline: string;
  bio: string;
  intent: UserIntent | null;
  experience_level: ExperienceLevel | null;
  portfolio_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  interests: string[];
  preferred_industries: string[];
  availability_hours_per_week: number | null;
  preferred_timezone: string;
  work_arrangement: WorkArrangement | null;
  compensation_preference: CompensationModel | null;
  preferred_language: string;
  city_region: string | null;
  visibility: ProfileVisibility;
  onboarding_completed: boolean;
  profile_completion_pct: number;
  account_status: string;
  created_at: string;
  updated_at: string;
}

export interface StartupRow {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  one_line_idea: string;
  industry: string;
  product_category: string;
  stage: StartupStage;
  required_skills: string[];
  expected_hours_per_week: number | null;
  work_arrangement: WorkArrangement;
  location_text: string | null;
  timezone: string;
  compensation_model: CompensationModel;
  visibility: StartupVisibility;
  is_details_public: boolean;
  status: StartupStatus;
  views_count: number;
  created_at: string;
  updated_at: string;
}

export interface SkillRow {
  id: string;
  slug: string;
  name: string;
  category: string;
}
