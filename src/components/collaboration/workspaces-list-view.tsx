"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Briefcase, Plus, ArrowRight, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { humanizeEnum } from "@/lib/utils/format";

interface WorkspaceMembership {
  workspace_id: string;
  role: string;
  title: string;
  workspaces: {
    id: string;
    name: string;
    description: string;
  } | null;
}

export function WorkspacesListView() {
  const router = useRouter();
  const [items, setItems] = React.useState<WorkspaceMembership[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showCreate, setShowCreate] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/workspaces")
      .then((res) => res.json())
      .then((json) => {
        if (active && json.ok) setItems(json.data || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/v1/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not create workspace.");
        return;
      }
      toast.success("Workspace created!");
      router.push(`/workspaces/${json.data.id}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="lime" size="sm" onClick={() => setShowCreate((p) => !p)}>
          <Plus className="h-4 w-4" />
          New Workspace
        </Button>
      </div>

      {showCreate ? (
        <Card className="border-lime/40">
          <CardContent className="p-6">
            <form onSubmit={handleCreate} className="space-y-3">
              <Input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Workspace name (e.g. Core Product Team)"
              />
              <Textarea
                className="min-h-[80px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short goal for this team workspace."
              />
              <Button type="submit" variant="lime" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Create Workspace
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
          Loading workspaces...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No team workspaces yet"
          description="Create a workspace for your team, or join one automatically when a founder accepts your startup application."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const ws = item.workspaces;
            if (!ws) return null;
            return (
              <Link key={ws.id} href={`/workspaces/${ws.id}`} className="group">
                <Card className="h-full transition-colors hover:border-lime/50">
                  <CardContent className="flex h-full flex-col p-6">
                    <div className="flex items-center justify-between">
                      <Badge variant="lime">{humanizeEnum(item.role)}</Badge>
                      <ArrowRight className="h-4 w-4 text-[var(--muted)] group-hover:text-lime" />
                    </div>
                    <h2 className="mt-4 font-display text-lg font-semibold group-hover:text-lime transition-colors">
                      {ws.name}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-xs text-[var(--muted)]">
                      {ws.description || "Shared execution space for tasks, milestones, and announcements."}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
