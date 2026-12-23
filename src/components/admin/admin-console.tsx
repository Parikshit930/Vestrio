"use client";

import * as React from "react";
import { toast } from "sonner";
import { ShieldAlert, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeDate, humanizeEnum } from "@/lib/utils/format";

interface AdminOverviewData {
  configured: boolean;
  stats: {
    totalAccounts: number;
    founders: number;
    builders: number;
    publishedStartups: number;
    activeWorkspaces: number;
    openReports: number;
    pendingPrivacyRequests: number;
  };
  recentReports: Array<{
    id: string;
    target_type: string;
    target_id: string | null;
    category: string;
    description: string;
    status: string;
    created_at: string;
  }>;
  auditLogs: Array<{
    id: string;
    actor_role: string;
    action: string;
    resource_type: string;
    reason: string;
    created_at: string;
  }>;
  featureFlags: Array<{
    key: string;
    description: string;
    enabled: boolean;
    rollout_pct: number;
  }>;
}

export function AdminConsole() {
  const [data, setData] = React.useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/overview");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Access denied.");
      } else {
        setError(null);
        setData(json.data);
      }
    } catch {
      setError("Network error loading admin console.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/overview")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) setError(json?.error?.message || "Access denied.");
        else {
          setError(null);
          setData(json.data);
        }
      })
      .catch(() => {
        if (active) setError("Network error loading admin console.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const takeAction = async (
    reportId: string,
    actionType: "dismiss_report" | "escalate",
  ) => {
    const res = await fetch("/api/v1/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId,
        actionType,
        reason: `Moderator ${actionType.replace("_", " ")} via admin console.`,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      toast.success("Action recorded in append-only audit log.");
      load();
    } else toast.error(json?.error?.message || "Action failed.");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Verifying privileges &amp; MFA...
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-danger/40 p-8">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-danger" />
          <div>
            <h2 className="font-display text-lg font-semibold text-danger">
              Privileged Access Required
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {error || "Admin role and AAL2 multi-factor authentication are required."}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const statItems = [
    { label: "Total Accounts", value: data.stats.totalAccounts },
    { label: "Founders", value: data.stats.founders },
    { label: "Builders", value: data.stats.builders },
    { label: "Published Startups", value: data.stats.publishedStartups },
    { label: "Active Workspaces", value: data.stats.activeWorkspaces },
    { label: "Open Reports", value: data.stats.openReports },
    { label: "Privacy Requests", value: data.stats.pendingPrivacyRequests },
  ];

  return (
    <div className="space-y-8">
      {!data.configured ? (
        <div className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <span>
            Privileged server database credentials are not configured yet. Follow{" "}
            <code>docs/ENVIRONMENT_SETUP.md</code> to enable live admin counts and moderation
            actions.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statItems.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-xs text-[var(--muted)]">{s.label}</p>
              <p className="mt-1 font-display text-3xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reports Queue */}
      <Card>
        <CardHeader>
          <CardTitle>Moderation &amp; Reports Queue</CardTitle>
          <CardDescription>
            Every decision is permanently recorded in <code>admin_audit_logs</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentReports.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No open reports.</p>
          ) : (
            <div className="space-y-3">
              {data.recentReports.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--border)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={r.status === "open" ? "warning" : "muted"}>
                        {humanizeEnum(r.status)}
                      </Badge>
                      <Badge variant="default">{humanizeEnum(r.category)}</Badge>
                      <span className="text-xs text-[var(--muted)]">{formatRelativeDate(r.created_at)}</span>
                    </div>
                    <p className="mt-2 text-sm text-[var(--fg)]">{r.description}</p>
                  </div>
                  {r.status === "open" ? (
                    <div className="flex shrink-0 gap-2">
                      <Button variant="outline" size="sm" onClick={() => takeAction(r.id, "dismiss_report")}>
                        Dismiss
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => takeAction(r.id, "escalate")}>
                        Escalate
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Append-only Audit Logs & Feature Flags */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Append-Only Audit Logs</CardTitle>
          </CardHeader>
          <CardContent>
            {data.auditLogs.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No administrative actions recorded yet.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {data.auditLogs.map((log) => (
                  <div key={log.id} className="rounded-xl border border-[var(--border)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-lime">{log.action}</span>
                      <span className="text-[var(--muted)]">{formatRelativeDate(log.created_at)}</span>
                    </div>
                    <p className="mt-1 text-[var(--muted)]">{log.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Feature Flags</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.featureFlags.map((flag) => (
              <div
                key={flag.key}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] p-3 text-xs"
              >
                <div>
                  <p className="font-mono font-semibold">{flag.key}</p>
                  <p className="mt-0.5 text-[var(--muted)]">{flag.description}</p>
                </div>
                <Badge variant={flag.enabled ? "success" : "muted"}>
                  {flag.enabled ? <CheckCircle2 className="h-3 w-3" /> : null}
                  {flag.enabled ? "On" : "Off"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
