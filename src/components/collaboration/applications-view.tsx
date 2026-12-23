"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FileText, Loader2, Check, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeDate, humanizeEnum } from "@/lib/utils/format";

interface AppItem {
  id: string;
  startup_id: string;
  pitch: string;
  status: string;
  relevant_url: string | null;
  availability_hours_per_week: number | null;
  created_at: string;
  startups: { id: string; name: string } | Array<{ id: string; name: string }> | null;
  profiles?: { id: string; full_name: string; headline: string } | Array<{ id: string; full_name: string; headline: string }> | null;
}

export function ApplicationsView() {
  const [scope, setScope] = React.useState<"sent" | "received">("sent");
  const [items, setItems] = React.useState<AppItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async (activeScope: "sent" | "received") => {
    try {
      const res = await fetch(`/api/v1/applications?scope=${activeScope}`);
      const json = await res.json();
      if (json.ok) setItems(json.data || []);
      else toast.error(json?.error?.message || "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/v1/applications?scope=${scope}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (json.ok) setItems(json.data || []);
        else toast.error(json?.error?.message || "Failed to load applications.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope]);

  const updateStatus = async (id: string, status: "shortlisted" | "accepted" | "rejected" | "withdrawn") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/v1/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Action failed.");
        return;
      }
      toast.success(`Application ${status}.`);
      load(scope);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
        {(["sent", "received"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScope(s)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              scope === s ? "bg-lime text-obsidian" : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {s === "sent" ? "Applications Sent" : "Received (Founder)"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
          Loading applications...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={scope === "sent" ? "No applications sent yet" : "No applications received yet"}
          description={
            scope === "sent"
              ? "Browse published startups and submit a thoughtful pitch to join a team."
              : "Applications to your published startups will appear here for review."
          }
          action={
            <Button asChild variant="lime" size="sm">
              <Link href={scope === "sent" ? "/startups" : "/startups/new"}>
                {scope === "sent" ? "Explore Startups" : "Publish Startup"}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const startup = Array.isArray(item.startups) ? item.startups[0] : item.startups;
            const applicant = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;
            return (
              <Card key={item.id}>
                <CardContent className="p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            item.status === "accepted"
                              ? "success"
                              : item.status === "rejected"
                                ? "danger"
                                : "lime"
                          }
                        >
                          {humanizeEnum(item.status)}
                        </Badge>
                        <span className="text-xs text-[var(--muted)]">
                          {formatRelativeDate(item.created_at)}
                        </span>
                      </div>
                      <h2 className="font-display text-lg font-semibold">
                        {scope === "received"
                          ? applicant?.full_name || "Builder"
                          : startup?.name || "Startup"}
                      </h2>
                      {scope === "received" && startup ? (
                        <p className="text-xs text-[var(--muted)]">
                          Applied to <strong>{startup.name}</strong>
                          {applicant?.headline ? ` · ${applicant.headline}` : ""}
                        </p>
                      ) : null}
                      <p className="max-w-2xl text-sm text-[var(--muted)] whitespace-pre-wrap">
                        {item.pitch}
                      </p>
                      {item.availability_hours_per_week ? (
                        <p className="text-xs text-[var(--muted)]">
                          Availability: {item.availability_hours_per_week} hrs/week
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {scope === "sent" && item.status === "pending" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === item.id}
                          onClick={() => updateStatus(item.id, "withdrawn")}
                        >
                          Withdraw
                        </Button>
                      ) : null}
                      {scope === "received" && (item.status === "pending" || item.status === "shortlisted") ? (
                        <>
                          <Button
                            variant="lime"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => updateStatus(item.id, "accepted")}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Accept
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => updateStatus(item.id, "rejected")}
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
