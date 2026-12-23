"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Loader2, Lock, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { INDUSTRIES } from "@/lib/validations/schemas";

export function StartupWizard() {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
  const [submitting, setSubmitting] = React.useState(false);

  const [name, setName] = React.useState("");
  const [oneLineIdea, setOneLineIdea] = React.useState("");
  const [industry, setIndustry] = React.useState<string>(INDUSTRIES[0]);
  const [productCategory, setProductCategory] = React.useState("");
  const [stage, setStage] = React.useState("idea");

  const [problemStatement, setProblemStatement] = React.useState("");
  const [proposedSolution, setProposedSolution] = React.useState("");
  const [targetAudience, setTargetAudience] = React.useState("");
  const [longTermVision, setLongTermVision] = React.useState("");
  const [applicationRequirements, setApplicationRequirements] = React.useState("");

  const [skillsText, setSkillsText] = React.useState("");
  const [expectedHours, setExpectedHours] = React.useState("15");
  const [workArrangement, setWorkArrangement] = React.useState("remote");
  const [locationText, setLocationText] = React.useState("");
  const [compensationModel, setCompensationModel] = React.useState("equity");
  const [visibility, setVisibility] = React.useState("members_only");
  const [isDetailsPublic, setIsDetailsPublic] = React.useState(false);
  const [status, setStatus] = React.useState("published");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const requiredSkills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 25);

      const res = await fetch("/api/v1/startups", {
        method: "POST",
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
        toast.error(json?.error?.message || "Could not create startup.");
        return;
      }
      toast.success(status === "published" ? "Startup published!" : "Draft saved!");
      router.push(`/startups/${json.data.id}`);
      router.refresh();
    } catch {
      toast.error("Network error creating startup.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
          Step {step} of 3
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          Create a Startup Listing
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Public summaries help builders discover you. Confidential details stay locked unless you
          opt to share them.
        </p>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 ? (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-semibold">1. Public summary</h2>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Startup name *</label>
                  <Input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. KisanGrid"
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
                    placeholder="Summarize what you are building in one clear sentence."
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
                        <option key={i} value={i}>{i}</option>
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
                  <label className="mb-1.5 block text-xs font-semibold">Product category (optional)</label>
                  <Input
                    value={productCategory}
                    onChange={(e) => setProductCategory(e.target.value)}
                    placeholder="e.g. B2B SaaS, Mobile App, Marketplace"
                  />
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold">2. Protected details</h2>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Stored in a separate RLS-protected table. Only you and accepted team members
                      can view these by default.
                    </p>
                  </div>
                  <Lock className="h-5 w-5 shrink-0 text-lime" />
                </div>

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
                      className="min-h-[80px]"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="Who experiences this problem most?"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Long-term vision</label>
                    <Textarea
                      className="min-h-[80px]"
                      value={longTermVision}
                      onChange={(e) => setLongTermVision(e.target.value)}
                      placeholder="Where can this go in 3–5 years?"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Application requirements</label>
                  <Textarea
                    className="min-h-[80px]"
                    value={applicationRequirements}
                    onChange={(e) => setApplicationRequirements(e.target.value)}
                    placeholder="What should applicants include in their pitch?"
                  />
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-semibold">3. Team needs &amp; visibility</h2>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Required skills (comma-separated)
                  </label>
                  <Input
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="e.g. Next.js, TypeScript, Product Design, Growth Marketing"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Expected hours / week
                    </label>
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
                      <option value="published">Publish now</option>
                      <option value="draft">Save as draft</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4 text-xs leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDetailsPublic}
                    onChange={(e) => setIsDetailsPublic(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#B7F36B]"
                  />
                  <span>
                    Allow viewers who can see this listing to also read my problem statement,
                    solution, audience, and vision. Leave unchecked to keep them strictly private
                    to accepted team members.
                  </span>
                </label>
              </div>
            ) : null}

            <div className="flex items-center justify-between border-t border-[var(--border)] pt-5">
              {step > 1 ? (
                <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
              ) : (
                <span />
              )}
              {step < 3 ? (
                <Button
                  type="button"
                  variant="lime"
                  onClick={() => {
                    if (step === 1 && (name.trim().length < 2 || oneLineIdea.trim().length < 10)) {
                      toast.error("Please enter a startup name and a one-line idea (min 10 chars).");
                      return;
                    }
                    setStep(step + 1);
                  }}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" variant="lime" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Rocket className="h-4 w-4" />
                  )}
                  {status === "published" ? "Publish Startup" : "Save Draft"}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
