-- ==============================================================================
-- VESTRIO System Reference Seed (ZERO dummy users, ZERO fake startups!)
-- Only structural taxonomy, initial policy versions, feature flags, & future plan definitions.
-- All user profiles, startups, applications, messages, and teams are created by real customers.
-- ==============================================================================

-- Standard skill taxonomy
insert into public.skills (slug, name, category) values
  ('typescript', 'TypeScript', 'Engineering'),
  ('javascript', 'JavaScript', 'Engineering'),
  ('react', 'React', 'Engineering'),
  ('nextjs', 'Next.js', 'Engineering'),
  ('nodejs', 'Node.js', 'Engineering'),
  ('python', 'Python', 'Engineering'),
  ('go', 'Go', 'Engineering'),
  ('rust', 'Rust', 'Engineering'),
  ('java', 'Java', 'Engineering'),
  ('kotlin', 'Kotlin', 'Mobile'),
  ('swift', 'Swift', 'Mobile'),
  ('flutter', 'Flutter', 'Mobile'),
  ('react-native', 'React Native', 'Mobile'),
  ('postgresql', 'PostgreSQL', 'Data & Backend'),
  ('supabase', 'Supabase', 'Data & Backend'),
  ('graphql', 'GraphQL', 'Data & Backend'),
  ('docker', 'Docker', 'Cloud & DevOps'),
  ('kubernetes', 'Kubernetes', 'Cloud & DevOps'),
  ('gcp', 'Google Cloud', 'Cloud & DevOps'),
  ('aws', 'AWS', 'Cloud & DevOps'),
  ('cybersecurity', 'Cybersecurity', 'Security'),
  ('machine-learning', 'Machine Learning', 'AI & Data'),
  ('data-science', 'Data Science', 'AI & Data'),
  ('data-engineering', 'Data Engineering', 'AI & Data'),
  ('ui-design', 'UI Design', 'Design'),
  ('ux-research', 'UX Research', 'Design'),
  ('product-design', 'Product Design', 'Design'),
  ('figma', 'Figma', 'Design'),
  ('brand-design', 'Brand Design', 'Design'),
  ('motion-design', 'Motion Design', 'Design'),
  ('product-management', 'Product Management', 'Product'),
  ('growth-marketing', 'Growth Marketing', 'Marketing'),
  ('seo', 'SEO & Content', 'Marketing'),
  ('performance-marketing', 'Performance Marketing', 'Marketing'),
  ('community-building', 'Community Building', 'Marketing'),
  ('b2b-sales', 'B2B Sales', 'Business'),
  ('partnerships', 'Partnerships', 'Business'),
  ('operations', 'Operations', 'Business'),
  ('finance', 'Finance & Fundraising', 'Business'),
  ('legal-compliance', 'Legal & Compliance', 'Business')
on conflict (slug) do nothing;

-- Initial draft policy versions (must be reviewed by Indian legal counsel before public launch)
insert into public.policy_versions (policy_type, version, title, summary, effective_from, is_current) values
  ('privacy_policy', '0.1.0-draft', 'Vestrio Privacy Policy (Draft — Counsel Review Pending)', 'Draft privacy notice outlining data minimisation, purpose limitation, and DPDP readiness.', '2026-12-23T00:00:00Z', true),
  ('terms_of_service', '0.1.0-draft', 'Vestrio Terms of Service (Draft — Counsel Review Pending)', 'Draft terms governing founder/builder conduct, platform neutrality, and 18+ eligibility.', '2026-12-23T00:00:00Z', true),
  ('community_guidelines', '0.1.0-draft', 'Vestrio Community Guidelines (Draft)', 'Community standards prohibiting spam, fraud, harassment, and unlawful content.', '2026-12-23T00:00:00Z', true),
  ('marketing_consent', '0.1.0-draft', 'Optional Product Updates Consent', 'Optional unbundled consent for product updates and startup community news.', '2026-12-23T00:00:00Z', true)
on conflict (policy_type, version) do nothing;

-- Feature flags (billing and external AI strictly disabled in initial release)
insert into public.feature_flags (key, description, enabled, rollout_pct) values
  ('enable_billing', 'Enables paid subscription checkout (requires legal/tax review & gateway config)', false, 0),
  ('enable_external_ai_matching', 'Enables optional LLM-based matching provider adapter', false, 0),
  ('enable_email_notifications', 'Enables outbound email via configured provider adapter', false, 0),
  ('enable_public_builder_directory', 'Allows public discovery of builders who opt into public visibility', true, 100),
  ('enable_file_attachments', 'Allows quarantined attachment metadata upload in workspaces/messages', true, 100),
  ('require_admin_mfa', 'Requires AAL2 MFA for all admin dashboard routes and privileged APIs', true, 100)
on conflict (key) do nothing;

-- Future-ready subscription plan architecture (is_active = false; free during beta)
insert into public.subscription_plans (code, name, description, monthly_price_inr_paise, features, is_active, is_public, sort_order) values
  ('free_beta', 'Early Builder & Founder (Beta)', 'Full core access during Vestrio closed beta at zero cost.', 0,
    '["Google sign-in & founder/builder profile","Publish startup opportunities","Explainable deterministic matching","Connections & private realtime messaging","Team workspace, Kanban tasks & milestones","Privacy & safety controls"]'::jsonb,
    false, true, 1),
  ('founder_pro', 'Founder Pro (Planned)', 'Future tier for high-velocity founding teams. Billing is not yet enabled.', null,
    '["Everything in Free Beta","Enhanced matching insights","Expanded workspace storage","Priority verification workflows"]'::jsonb,
    false, true, 2),
  ('team_pro', 'Team Workspace Pro (Planned)', 'Future collaboration tier for growing startup teams. Billing is not yet enabled.', null,
    '["Everything in Founder Pro","Extended activity history","Custom role templates","Structured milestone exports"]'::jsonb,
    false, true, 3)
on conflict (code) do nothing;
