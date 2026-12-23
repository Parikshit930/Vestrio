"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Rocket, Users, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { INDUSTRIES } from "@/lib/validations/schemas";
import type { SkillRow } from "@/lib/supabase/types";

interface OnboardingWizardProps {
  initialName: string;
  initialUsername: string;
  skills: SkillRow[];
}

export function OnboardingWizard({ initialName, initialUsername, skills }: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
  const [submitting, setSubmitting] = React.useState(false);

  const [intent, setIntent] = React.useState<"founder" | "builder" | "both">("both");
  const [fullName, setFullName] = React.useState(initialName);
  const [username, setUsername] = React.useState(initialUsername);
  const [headline, setHeadline] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [experienceLevel, setExperienceLevel] = React.useState("intermediate");
  const [selectedSkills, setSelectedSkills] = React.useState<string[]>([]);
  const [selectedIndustries, setSelectedIndustries] = React.useState<string[]>([]);
  const [availability, setAvailability] = React.useState("15");
  const [workArrangement, setWorkArrangement] = React.useState("remote");
  const [compensation, setCompensation] = React.useState("equity");
  const [cityRegion, setCityRegion] = React.useState("");
  const [portfolioUrl, setPortfolioUrl] = React.useState("");
  const [githubUrl, setGithubUrl] = React.useState("");
  const [linkedinUrl, setLinkedinUrl] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "members_only" | "private">("members_only");
  const [age18Confirmed, setAge18Confirmed] = React.useState(false);
  const [marketingOptIn, setMarketingOptIn] = React.useState(false);

  const toggleItem = (list: string[], value: string, max: number, setter: (v: string[]) => void) => {
    if (list.includes(value)) setter(list.filter((i) => i !== value));
    else if (list.length < max) setter([...list, value]);
  };

  const completionEstimate = React.useMemo(() => {
    let score = 0;
    if (fullName.trim().length >= 2) score += 20;
    if (/^[a-z0-9_]{3,32}$/.test(username.trim())) score += 15;
    if (headline.trim()) score += 15;
    if (bio.trim()) score += 15;
    if (selectedSkills.length > 0) score += 15;
    if (selectedIndustries.length > 0) score += 10;
    if (age18Confirmed) score += 10;
    return score;
  }, [fullName, username, headline, bio, selectedSkills, selectedIndustries, age18Confirmed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!age18Confirmed) {
      toast.error("Please confirm you are 18 years or older to continue.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent,
          age18Confirmed: true,
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          headline: headline.trim(),
          bio: bio.trim(),
          experienceLevel,
          skillSlugs: selectedSkills,
          preferredIndustries: selectedIndustries,
          availabilityHoursPerWeek: availability ? Number(availability) : null,
          workArrangement,
          compensationPreference: compensation,
          cityRegion: cityRegion.trim() || null,
          portfolioUrl: portfolioUrl.trim(),
          githubUrl: githubUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          visibility,
          marketingOptIn,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not save onboarding details.");
        return;
      }
      toast.success("Profile saved! Welcome to Vestrio.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Network error saving profile. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
          <span>Step {step} of 3</span>
          <span>Profile readiness: {completionEstimate}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full bg-lime transition-all duration-300"
            style={{ width: `${Math.max(10, (step / 3) * 100)}%` }}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 ? (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-bold sm:text-3xl">
                    What brings you to Vestrio?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Choose your primary intent — you can change this anytime.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { value: "founder", title: "I have an idea", desc: "Publish a startup & recruit a team.", icon: Rocket },
                    { value: "builder", title: "Join a startup", desc: "Find projects matching your skills.", icon: Users },
                    { value: "both", title: "Both", desc: "Lead ideas and collaborate on others.", icon: Sparkles },
                  ].map((option) => {
                    const Icon = option.icon;
                    const active = intent === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setIntent(option.value as "founder" | "builder" | "both")}
                        className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                          active
                            ? "border-lime bg-lime/10"
                            : "border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-lime/40"
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${active ? "text-lime" : "text-[var(--muted)]"}`} />
                        <span className="mt-3 font-display text-sm font-semibold">{option.title}</span>
                        <span className="mt-1 text-xs text-[var(--muted)]">{option.desc}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                      Full name *
                    </label>
                    <Input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                      Username *
                    </label>
                    <Input
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                      placeholder="e.g. aarav_builds"
                      minLength={3}
                      maxLength={32}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                    Professional headline (optional)
                  </label>
                  <Input
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Full-stack engineer building climate tools"
                    maxLength={180}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                    Short introduction (optional)
                  </label>
                  <Textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share what you build, what excites you, and what kind of team you're looking for."
                    maxLength={2000}
                  />
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold">Skills &amp; preferences</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    These power our explainable matching engine. You can skip optional fields and
                    update them later in Settings.
                  </p>
                </div>

                {skills.length > 0 ? (
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-[var(--fg)]">
                      Select skills ({selectedSkills.length}/20)
                    </label>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto rounded-xl border border-[var(--border)] p-3">
                      {skills.map((skill) => {
                        const active = selectedSkills.includes(skill.slug);
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            onClick={() => toggleItem(selectedSkills, skill.slug, 20, setSelectedSkills)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-lime bg-lime text-obsidian"
                                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg)] hover:border-lime/50"
                            }`}
                          >
                            {skill.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[var(--fg)]">
                    Preferred industries ({selectedIndustries.length}/15)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {INDUSTRIES.map((industry) => {
                      const active = selectedIndustries.includes(industry);
                      return (
                        <button
                          key={industry}
                          type="button"
                          onClick={() =>
                            toggleItem(selectedIndustries, industry, 15, setSelectedIndustries)
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-lime bg-lime/15 text-lime"
                              : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {industry}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Experience level</label>
                    <select
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                    >
                      <option value="beginner">Beginner / Student</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="lead">Lead / Architect</option>
                      <option value="executive">Founder / Executive</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Availability (hours / week)
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={80}
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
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
                    <label className="mb-1.5 block text-xs font-semibold">
                      Compensation expectation
                    </label>
                    <select
                      value={compensation}
                      onChange={(e) => setCompensation(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                    >
                      <option value="equity">Equity discussion</option>
                      <option value="hybrid_paid_equity">Paid + Equity</option>
                      <option value="paid">Paid</option>
                      <option value="stipend">Stipend</option>
                      <option value="volunteer">Volunteer / Learning</option>
                      <option value="undecided">Open to discuss</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold">Links, visibility &amp; consent</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    All external links are optional and must use HTTPS. We do not collect ID numbers
                    or precise location coordinates.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">City / general region</label>
                    <Input
                      value={cityRegion}
                      onChange={(e) => setCityRegion(e.target.value)}
                      placeholder="e.g. Bengaluru, India"
                      maxLength={100}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Profile visibility</label>
                    <select
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value as "public" | "members_only" | "private")}
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                    >
                      <option value="members_only">Signed-in members only (Recommended)</option>
                      <option value="public">Public directory</option>
                      <option value="private">Private (only you)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Portfolio URL <span className="font-normal text-[var(--muted)]">(optional)</span>
                    </label>
                    <Input
                      type="text"
                      inputMode="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="yourportfolio.dev (optional)"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      GitHub URL <span className="font-normal text-[var(--muted)]">(optional)</span>
                    </label>
                    <Input
                      type="text"
                      inputMode="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="github.com/username (optional)"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    LinkedIn URL <span className="font-normal text-[var(--muted)]">(optional)</span>
                  </label>
                  <Input
                    type="text"
                    inputMode="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="linkedin.com/in/username (optional)"
                  />
                </div>

                <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4">
                  <label className="flex items-start gap-3 text-xs leading-relaxed cursor-pointer">
                    <input
                      type="checkbox"
                      checked={age18Confirmed}
                      onChange={(e) => setAge18Confirmed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#B7F36B]"
                      required
                    />
                    <span>
                      <strong>18+ Eligibility Confirmation (Required):</strong> I confirm that I am
                      18 years of age or older and agree to follow Vestrio&apos;s Community
                      Guidelines.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-xs leading-relaxed text-[var(--muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#B7F36B]"
                    />
                    <span>
                      <strong>Optional Product Updates:</strong> Send me occasional updates about
                      new Vestrio features. (Unbundled — you can withdraw anytime in Settings.)
                    </span>
                  </label>
                </div>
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
                    if (step === 1 && (!fullName.trim() || !/^[a-z0-9_]{3,32}$/.test(username.trim()))) {
                      toast.error("Enter your full name and a valid username (3–32 lowercase chars).");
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
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Complete Setup
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
