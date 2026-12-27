"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Lock, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { INDUSTRIES } from "@/lib/validations/schemas";

export interface StartupEditInitialData {
  id: string;
  name: string;
  one_line_idea: string;
  industry: string;
  product_category: string | null;
  stage: string;
  required_skills: string[] | null;
  expected_hours_per_week: number | null;
  work_arrangement: string;
  location_text: string | null;
  compensation_model: string;
  visibility: string;
  is_details_public: boolean;
  status: string;
  problem_statement: string;
  proposed_solution: string;
  target_audience: string;
  long_term_vision: string;
  application_requirements: string;
}

interface StartupEditFormProps {
  initial: StartupEditInitialData;
}

export function StartupEditForm({ initial }: StartupEditFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);

  const [name, setName] = React.useState(initial.name);
  const [oneLineIdea, setOneLineIdea] = React.useState(initial.one_line_idea);
  const [industry, setIndustry] = React.useState(
    (INDUSTRIES as readonly string[]).includes(initial.industry) ? initial.industry : INDUSTRIES[0],
  );
  const [productCategory, setProductCategory] = React.useState(initial.product_category ?? "");
  const [stage, setStage] = React.useState(initial.stage);

  const [problemStatement, setProblemStatement] = React.useState(initial.problem_statement);
  const [proposedSolution, setProposedSolution] = React.useState(initial.proposed_solution);
  const [targetAudience, setTargetAudience] = React.useState(initial.target_audience);
  const [longTermVision, setLongTermVision] = React.useState(initial.long_term_vision);
  const [applicationRequirements, setApplicationRequirements] = React.useState(
    initial.application_requirements,
  );

  const [skillsText, setSkillsText] = React.useState((initial.required_skills ?? []).join(", "));
  const [expectedHours, setExpectedHours] = React.useState(
    initial.expected_hours_per_week ? String(initial.expected_hours_per_week) : "",
  );
  const [workArrangement, setWorkArrangement] = React.useState(initial.work_arrangement);
  const [locationText, setLocationText] = React.useState(initial.location_text ?? "");
  const [compensationModel, setCompensationModel] = React.useState(initial.compensation_model);
  const [visibility, setVisibility] = React.useState(initial.visibility);
  const [isDetailsPublic, setIsDetailsPublic] = React.useState(initial.is_details_public);
  const [status, setStatus] = React.useState(initial.status);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Startup name must be at least 2 characters.");
      return;
    }
    if (oneLineIdea.trim().length < 10) {
      toast.error("One-line idea must be at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const requiredSkills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 25);

      const res = await fetch(`/api/v1/startups/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          oneLineIdea: oneLineIdea.trim(),
          industry,
          productCategory: productCategory.trim(),
          stage,
          requiredSkills,
          expectedHoursPerWeek: expectedHours ? Number(expectedHours) : null,
          workArrangement,
          locationText: locationText.trim() || null,
          compensationModel,
          visibility,
          isDetailsPublic,
          status,
          problemStatement: problemStatement.trim(),
          proposedSolution: proposedSolution.trim(),
          targetAudience: targetAudience.trim(),
          longTermVision: longTermVision.trim(),
          applicationRequirements: applicationRequirements.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not update startup.");
        return;
      }

      toast.success("Startup updated!");
      router.push(`/startups/${initial.id}`);
      router.refresh();
    } catch {
      toast.error("Network error updating startup.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href={`/startups/${initial.id}`}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to listing
          </Link>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">
            Edit Startup
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Update your public summary, confidential details, team needs, and visibility.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Public summary</CardTitle>
            <CardDescription>Shown to builders discovering your startup.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Startup name *</label>
              <Input
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">One-line idea *</label>
              <Input
                required
                minLength={10}
                maxLength={220}
                value={oneLineIdea}
                onChange={(e) => setOneLineIdea(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Industry *</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  {INDUSTRIES.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Current stage *</label>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="idea">Idea</option>
                  <option value="validation">Validation</option>
                  <option value="prototype">Prototype</option>
                  <option value="mvp">MVP</option>
                  <option value="early_traction">Early Traction</option>
                  <option value="growth">Growth</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Product category (optional)
              </label>
              <Input
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
                placeholder="e.g. B2B SaaS, Mobile App, Marketplace"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lock className="h-4 w-4 text-lime" />
              Protected details
            </CardTitle>
            <CardDescription>
              Stored separately under RLS. Only visible to you and accepted team members unless
              you opt to share them below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Problem statement</label>
              <Textarea
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What specific pain point are you solving?"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Proposed solution</label>
              <Textarea
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
                placeholder="How does your product solve this differently?"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Target audience</label>
                <Textarea
                  className="min-h-[88px]"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Who experiences this problem most?"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Long-term vision</label>
                <Textarea
                  className="min-h-[88px]"
                  value={longTermVision}
                  onChange={(e) => setLongTermVision(e.target.value)}
                  placeholder="Where can this go in 3–5 years?"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Application requirements</label>
              <Textarea
                className="min-h-[88px]"
                value={applicationRequirements}
                onChange={(e) => setApplicationRequirements(e.target.value)}
                placeholder="What should applicants include in their pitch?"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Team needs &amp; visibility</CardTitle>
            <CardDescription>Control who can see your listing and what skills you need.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Required skills (comma-separated)
              </label>
              <Input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="e.g. Next.js, TypeScript, Product Design"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Expected hours / week</label>
                <Input
                  type="number"
                  min={1}
                  max={80}
                  value={expectedHours}
                  onChange={(e) => setExpectedHours(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Work arrangement</label>
                <select
                  value={workArrangement}
                  onChange={(e) => setWorkArrangement(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">On-site</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Compensation model</label>
                <select
                  value={compensationModel}
                  onChange={(e) => setCompensationModel(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="equity">Equity discussion</option>
                  <option value="hybrid_paid_equity">Paid + Equity</option>
                  <option value="paid">Paid</option>
                  <option value="stipend">Stipend</option>
                  <option value="volunteer">Volunteer</option>
                  <option value="undecided">Undecided</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">City / timezone note</label>
                <Input
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. Bengaluru / IST friendly"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Listing visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="members_only">Signed-in members only</option>
                  <option value="public">Public (featured eligible)</option>
                  <option value="unlisted">Unlisted link only</option>
                  <option value="private">Private (only you)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Publication status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="paused">Paused</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4 text-xs leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={isDetailsPublic}
                onChange={(e) => setIsDetailsPublic(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#2DD4BF]"
              />
              <span>
                Allow viewers who can see this listing to also read my problem statement, solution,
                audience, and vision. Leave unchecked to keep them strictly private to accepted team
                members.
              </span>
            </label>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-3 pb-6">
          <Button asChild variant="outline" disabled={submitting}>
            <Link href={`/startups/${initial.id}`}>Cancel</Link>
          </Button>
          <Button type="submit" variant="lime" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
