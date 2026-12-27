"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Loader2, CheckCircle2, Flag, Trash2, Megaphone, MessageSquare, LayoutGrid } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TeamChatPanel } from "@/components/collaboration/team-chat-panel";
import { formatDate, formatRelativeDate, humanizeEnum } from "@/lib/utils/format";

const TASK_COLUMNS = [
  { key: "backlog", label: "Backlog" },
  { key: "todo", label: "To Do" },
  { key: "in_progress", label: "In Progress" },
  { key: "in_review", label: "In Review" },
  { key: "completed", label: "Completed" },
] as const;

interface TaskRow {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
}

interface MilestoneRow {
  id: string;
  title: string;
  due_date: string | null;
  is_completed: boolean;
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

interface WorkspaceData {
  workspace: { id: string; name: string; description: string };
  myRole: string;
  currentUserId: string;
  teamConversationId: string | null;
  members: Array<{ user_id: string; role: string; title: string; profiles: { full_name: string } | null }>;
  tasks: TaskRow[];
  milestones: MilestoneRow[];
  announcements: AnnouncementRow[];
  activity: Array<{ id: string; summary: string; created_at: string }>;
}

export function WorkspaceDetailView({ workspaceId }: { workspaceId: string }) {
  const [tab, setTab] = React.useState<"board" | "chat">("board");
  const [data, setData] = React.useState<WorkspaceData | null>(null);
  const [draggingTaskId, setDraggingTaskId] = React.useState<string | null>(null);
  const [dropColKey, setDropColKey] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [newTaskTitle, setNewTaskTitle] = React.useState("");
  const [newTaskPriority, setNewTaskPriority] = React.useState("medium");
  const [newMilestoneTitle, setNewMilestoneTitle] = React.useState("");
  const [newAnnouncementTitle, setNewAnnouncementTitle] = React.useState("");
  const [newAnnouncementBody, setNewAnnouncementBody] = React.useState("");

  const load = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/workspaces/${workspaceId}`);
      const json = await res.json();
      if (!json.ok) setError(json?.error?.message || "Access denied.");
      else setData(json.data);
    } catch {
      setError("Network error loading workspace.");
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/v1/workspaces/${workspaceId}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (!json.ok) setError(json?.error?.message || "Access denied.");
        else setData(json.data);
      })
      .catch(() => {
        if (active) setError("Network error loading workspace.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const res = await fetch(`/api/v1/workspaces/${workspaceId}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTaskTitle.trim(), priority: newTaskPriority, status: "todo" }),
    });
    const json = await res.json();
    if (json.ok) {
      setNewTaskTitle("");
      toast.success("Task added");
      load();
    } else toast.error(json?.error?.message || "Could not add task.");
  };

  const moveTask = async (taskId: string, status: string) => {
    const prevTasks = data?.tasks ?? [];
    // Optimistic instant move for 120fps feel
    setData((prev) =>
      prev
        ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) }
        : prev,
    );
    const res = await fetch(`/api/v1/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setData((prev) => (prev ? { ...prev, tasks: prevTasks } : prev));
      toast.error("Failed to update task.");
    }
  };

  const deleteTask = async (taskId: string) => {
    const res = await fetch(`/api/v1/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) load();
  };

  const addMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    const res = await fetch(`/api/v1/workspaces/${workspaceId}/milestones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newMilestoneTitle.trim() }),
    });
    if (res.ok) {
      setNewMilestoneTitle("");
      toast.success("Milestone added");
      load();
    }
  };

  const toggleMilestone = async (milestoneId: string, isCompleted: boolean) => {
    const res = await fetch(`/api/v1/workspaces/${workspaceId}/milestones`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestoneId, isCompleted: !isCompleted }),
    });
    if (res.ok) load();
  };

  const postAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/v1/workspaces/${workspaceId}/announcements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newAnnouncementTitle.trim(),
        body: newAnnouncementBody.trim(),
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setNewAnnouncementTitle("");
      setNewAnnouncementBody("");
      toast.success("Announcement posted");
      load();
    } else toast.error(json?.error?.message || "Only workspace admins can post.");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Loading workspace...
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-10 text-center">
        <p className="text-danger font-semibold">{error || "Workspace unavailable."}</p>
      </Card>
    );
  }

  const completedCount = data.tasks.filter((t) => t.status === "completed").length;
  const pct = data.tasks.length > 0 ? Math.round((completedCount / data.tasks.length) * 100) : 0;
  const isAdmin = data.myRole === "owner" || data.myRole === "admin";
  const memberNames = Object.fromEntries(
    data.members.map((m) => [m.user_id, m.profiles?.full_name || "Member"]),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="lime">{humanizeEnum(data.myRole)}</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {data.workspace.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{data.workspace.description}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-[var(--muted)]">Task progress</p>
          <p className="font-display text-2xl font-bold text-lime">{pct}%</p>
        </div>
      </div>

      {/* Workspace Tabs: Board & Overview | Team Chat */}
      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
        <button
          type="button"
          onClick={() => setTab("board")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            tab === "board" ? "bg-lime text-[#071112]" : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Board &amp; Overview
        </button>
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            tab === "chat" ? "bg-lime text-[#071112]" : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Team Chat
        </button>
      </div>

      {tab === "chat" ? (
        <TeamChatPanel
          conversationId={data.teamConversationId}
          currentUserId={data.currentUserId}
          workspaceName={data.workspace.name}
          memberNames={memberNames}
        />
      ) : (
        <>
      {/* Quick add task */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={addTask} className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a new task to the Kanban board..."
              className="flex-1"
            />
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value)}
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <Button type="submit" variant="lime">
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Kanban board (supports native drag-and-drop + accessible status dropdown) */}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[920px] grid-cols-5 gap-3">
          {TASK_COLUMNS.map((col) => {
            const colTasks = data.tasks.filter((t) => t.status === col.key);
            const isOver = dropColKey === col.key;
            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dropColKey !== col.key) setDropColKey(col.key);
                }}
                onDragLeave={() => {
                  if (dropColKey === col.key) setDropColKey(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData("text/plain") || draggingTaskId;
                  setDropColKey(null);
                  setDraggingTaskId(null);
                  if (taskId) void moveTask(taskId, col.key);
                }}
                className={`flex min-h-[160px] flex-col rounded-2xl border p-3 transition-colors ${
                  isOver
                    ? "border-lime bg-lime/10"
                    : "border-[var(--border)] bg-[var(--surface)]/60"
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    {col.label}
                  </span>
                  <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-bold">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {colTasks.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingTaskId(task.id);
                        e.dataTransfer.setData("text/plain", task.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDraggingTaskId(null);
                        setDropColKey(null);
                      }}
                      className={`cursor-grab rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] p-3 text-xs transition-opacity active:cursor-grabbing ${
                        draggingTaskId === task.id ? "opacity-50" : "opacity-100"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[var(--fg)]">{task.title}</p>
                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          aria-label="Delete task"
                          className="text-[var(--muted)] hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            task.priority === "urgent"
                              ? "danger"
                              : task.priority === "high"
                                ? "warning"
                                : "muted"
                          }
                        >
                          {task.priority}
                        </Badge>
                        <select
                          aria-label="Move task status"
                          value={task.status}
                          onChange={(e) => moveTask(task.id, e.target.value)}
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] text-[var(--fg)]"
                        >
                          {TASK_COLUMNS.map((c) => (
                            <option key={c.key} value={c.key}>{c.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Milestones, Announcements & Team */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Flag className="h-4 w-4 text-lime" />
              Milestones
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={addMilestone} className="flex gap-2">
              <Input
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                placeholder="New milestone..."
                className="h-9 text-xs"
              />
              <Button type="submit" variant="outline" size="sm">Add</Button>
            </form>
            {data.milestones.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No milestones added yet.</p>
            ) : (
              data.milestones.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMilestone(m.id, m.is_completed)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--border)] p-2.5 text-left text-xs hover:border-lime/40 cursor-pointer"
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${m.is_completed ? "text-lime" : "text-[var(--muted)]"}`}
                  />
                  <span className={m.is_completed ? "line-through text-[var(--muted)]" : ""}>
                    {m.title}
                  </span>
                  {m.due_date ? (
                    <span className="ml-auto text-[10px] text-[var(--muted)]">{formatDate(m.due_date)}</span>
                  ) : null}
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4 text-lime" />
              Announcements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isAdmin ? (
              <form onSubmit={postAnnouncement} className="space-y-2">
                <Input
                  value={newAnnouncementTitle}
                  onChange={(e) => setNewAnnouncementTitle(e.target.value)}
                  placeholder="Announcement title"
                  className="h-9 text-xs"
                />
                <Textarea
                  value={newAnnouncementBody}
                  onChange={(e) => setNewAnnouncementBody(e.target.value)}
                  placeholder="Share an update..."
                  className="min-h-[60px] text-xs"
                />
                <Button type="submit" variant="outline" size="sm">Post</Button>
              </form>
            ) : null}
            {data.announcements.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No announcements yet.</p>
            ) : (
              data.announcements.map((a) => (
                <div key={a.id} className="rounded-xl border border-[var(--border)] p-3 text-xs">
                  <p className="font-semibold">{a.title}</p>
                  <p className="mt-1 text-[var(--muted)]">{a.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Team &amp; Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {data.members.map((m) => (
                <Link
                  key={m.user_id}
                  href={`/people/${m.user_id}`}
                  className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-[var(--surface-2)]"
                >
                  <span className="font-medium text-[var(--fg)] hover:text-lime">
                    {m.profiles?.full_name || "Member"}
                  </span>
                  <Badge variant="muted">{humanizeEnum(m.role)}</Badge>
                </Link>
              ))}
            </div>
            <div className="border-t border-[var(--border)] pt-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Recent activity
              </p>
              {data.activity.slice(0, 6).map((act) => (
                <p key={act.id} className="text-xs text-[var(--muted)]">
                  {act.summary}{" "}
                  <span className="text-[10px] opacity-70">· {formatRelativeDate(act.created_at)}</span>
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
        </>
      )}
    </div>
  );
}
