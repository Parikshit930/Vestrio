"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Globe,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeDate, getInitials } from "@/lib/utils/format";

interface ConversationItem {
  id: string;
  type: "direct" | "team_group" | "group" | "community";
  title: string | null;
  workspace_id: string | null;
  last_message_at: string | null;
  memberCount?: number;
  conversation_members: Array<{
    user_id: string;
    profiles: { id: string; full_name: string; username?: string | null; headline?: string | null } | null;
  }>;
}

interface MessageItem {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  profiles?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null;
}

interface DirectoryMember {
  id: string;
  full_name: string;
  username: string | null;
  headline: string;
}

export function MessagesView({ currentUserId }: { currentUserId: string }) {
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get("c");

  const [conversations, setConversations] = React.useState<ConversationItem[]>([]);
  const [encryptionMode, setEncryptionMode] = React.useState<string>("aes-256-gcm");
  const [selectedId, setSelectedId] = React.useState<string | null>(initialConvId);
  const [mobileShowChat, setMobileShowChat] = React.useState(Boolean(initialConvId));
  const [messages, setMessages] = React.useState<MessageItem[]>([]);
  const [loadingMsgs, setLoadingMsgs] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [msgSearch, setMsgSearch] = React.useState("");
  const [loadingList, setLoadingList] = React.useState(true);
  const [sending, setSending] = React.useState(false);

  // "+ New Chat / Group" modal state
  const [showNewChat, setShowNewChat] = React.useState(false);
  const [newChatMode, setNewChatMode] = React.useState<"direct" | "group">("direct");
  const [groupTitle, setGroupTitle] = React.useState("");
  const [dirQuery, setDirQuery] = React.useState("");
  const [directory, setDirectory] = React.useState<DirectoryMember[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = React.useState<string[]>([]);
  const [creatingChat, setCreatingChat] = React.useState(false);

  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  const fetchConversations = React.useCallback(async () => {
    try {
      const r = await fetch("/api/v1/conversations");
      const json = (await r.json()) as {
        ok?: boolean;
        data?: ConversationItem[];
        meta?: { encryption?: string };
      };
      if (json.ok) {
        const list = json.data ?? [];
        setConversations(list);
        if (json.meta?.encryption) setEncryptionMode(json.meta.encryption);
        setSelectedId((prev) => prev || list[0]?.id || null);
      }
    } catch {
      toast.error("Could not load conversations.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/conversations")
      .then((r) => r.json())
      .then((json: { ok?: boolean; data?: ConversationItem[]; meta?: { encryption?: string } }) => {
        if (!active) return;
        if (json.ok) {
          const list = json.data ?? [];
          setConversations(list);
          if (json.meta?.encryption) setEncryptionMode(json.meta.encryption);
          setSelectedId((prev) => prev || list[0]?.id || null);
        }
      })
      .catch(() => {
        if (active) toast.error("Could not load conversations.");
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchMessages = React.useCallback(async (convId: string, q: string) => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      const url = `/api/v1/conversations/${convId}/messages${params.size ? `?${params.toString()}` : ""}`;
      const r = await fetch(url);
      const json = (await r.json()) as { ok?: boolean; data?: MessageItem[] };
      if (json.ok && Array.isArray(json.data)) {
        setMessages(json.data);
      }
    } catch {
      // Ignore transient refresh error during realtime sync
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  React.useEffect(() => {
    if (!selectedId) return;
    let active = true;
    let refreshTimer: number | null = null;
    const timer = window.setTimeout(() => {
      if (active) {
        setLoadingMsgs(true);
        void fetchMessages(selectedId, msgSearch);
      }
    }, msgSearch ? 220 : 0);

    // Realtime acts as an encrypted change trigger: we re-fetch decrypted messages
    // over authenticated HTTPS so plaintext never travels inside Realtime broadcasts.
    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      ? supabase
          .channel(`conv:${selectedId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "messages",
              filter: `conversation_id=eq.${selectedId}`,
            },
            () => {
              if (refreshTimer) window.clearTimeout(refreshTimer);
              refreshTimer = window.setTimeout(() => {
                if (active) void fetchMessages(selectedId, msgSearch);
              }, 120);
            },
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      window.clearTimeout(timer);
      if (refreshTimer) window.clearTimeout(refreshTimer);
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [selectedId, msgSearch, fetchMessages]);

  React.useEffect(() => {
    if (!msgSearch) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, msgSearch]);

  // Directory search inside "+ New Chat"
  React.useEffect(() => {
    if (!showNewChat) return;
    let active = true;
    const t = window.setTimeout(() => {
      const qs = dirQuery.trim() ? `?q=${encodeURIComponent(dirQuery.trim())}` : "";
      fetch(`/api/v1/conversations/directory${qs}`)
        .then((r) => r.json())
        .then((json: { ok?: boolean; data?: DirectoryMember[] }) => {
          if (active && json.ok && Array.isArray(json.data)) {
            setDirectory(json.data);
          }
        })
        .catch(() => {});
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [showNewChat, dirQuery]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/v1/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: MessageItem;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        toast.error(json.error?.message || "Could not send message.");
        return;
      }
      setDraft("");
      setMessages((prev) => (prev.some((m) => m.id === json.data!.id) ? prev : [...prev, json.data!]));
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!selectedId) return;
    const res = await fetch(`/api/v1/conversations/${selectedId}/messages/${messageId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      toast.success("Message deleted.");
    } else {
      toast.error("Could not delete message.");
    }
  };

  const startDirect = async (recipientId: string) => {
    setCreatingChat(true);
    try {
      const res = await fetch("/api/v1/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "direct", recipientId }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { id?: string }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.id) {
        toast.error(json.error?.message || "Unable to start chat.");
        return;
      }
      setShowNewChat(false);
      await fetchConversations();
      setSelectedId(json.data.id);
      setMobileShowChat(true);
    } finally {
      setCreatingChat(false);
    }
  };

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (groupTitle.trim().length < 2 || selectedGroupIds.length === 0) {
      toast.error("Enter a group name and choose at least one member.");
      return;
    }
    setCreatingChat(true);
    try {
      const res = await fetch("/api/v1/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "group",
          title: groupTitle.trim(),
          memberIds: selectedGroupIds,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { id?: string }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.id) {
        toast.error(json.error?.message || "Unable to create group.");
        return;
      }
      toast.success("Encrypted group created!");
      setShowNewChat(false);
      setGroupTitle("");
      setSelectedGroupIds([]);
      await fetchConversations();
      setSelectedId(json.data.id);
      setMobileShowChat(true);
    } finally {
      setCreatingChat(false);
    }
  };

  const getTitle = (conv: ConversationItem) => {
    if (conv.title) return conv.title;
    const other = conv.conversation_members.find((m) => m.user_id !== currentUserId);
    return other?.profiles?.full_name || "Direct message";
  };

  const selectedConv = conversations.find((c) => c.id === selectedId) ?? null;
  const communityRooms = conversations.filter((c) => c.type === "community");
  const teamRooms = conversations.filter((c) => c.type === "team_group");
  const directAndGroupRooms = conversations.filter((c) => c.type === "group" || c.type === "direct");

  const getSenderName = (msg: MessageItem) => {
    const prof = Array.isArray(msg.profiles) ? msg.profiles[0] : msg.profiles;
    if (prof?.full_name) return prof.full_name;
    const member = selectedConv?.conversation_members.find((m) => m.user_id === msg.sender_id);
    return member?.profiles?.full_name || "Member";
  };

  const renderConvButton = (conv: ConversationItem) => {
    const active = selectedId === conv.id;
    const Icon =
      conv.type === "community" ? Globe : conv.type === "team_group" || conv.type === "group" ? Users : Lock;
    return (
      <button
        key={conv.id}
        type="button"
        onClick={() => {
          setSelectedId(conv.id);
          setMsgSearch("");
          setMobileShowChat(true);
        }}
        className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
          active ? "bg-lime/15 text-[var(--fg)]" : "hover:bg-[var(--surface-2)]/60"
        }`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
            active ? "border-lime/40 bg-lime/20 text-lime" : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-display text-sm font-semibold">{getTitle(conv)}</span>
            {conv.last_message_at ? (
              <span className="shrink-0 text-[10px] text-[var(--muted)]">
                {formatRelativeDate(conv.last_message_at)}
              </span>
            ) : null}
          </div>
          <p className="truncate text-[11px] text-[var(--muted)]">
            {conv.type === "community"
              ? "Open to all Vestrio members"
              : conv.type === "team_group"
                ? `Private team · ${conv.memberCount ?? conv.conversation_members.length} members`
                : conv.type === "group"
                  ? `Private group · ${conv.memberCount ?? conv.conversation_members.length} members`
                  : "Private direct chat"}
          </p>
        </div>
      </button>
    );
  };

  if (loadingList) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Opening Vestrio Encrypted Chat...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Subtle Encryption Engine Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          title="Messages are encrypted in transit (HTTPS) and at rest using AES-256-GCM with per-room HKDF-SHA256 derived keys."
          className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold text-lime"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Vestrio Chat Engine · {encryptionMode === "aes-256-gcm" ? "AES-256-GCM Encrypted" : "HTTPS Protected"}
        </span>
        <Button type="button" variant="lime" size="sm" onClick={() => setShowNewChat((v) => !v)}>
          {showNewChat ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showNewChat ? "Close" : "New Chat / Group"}
        </Button>
      </div>

      {/* Inline "+ New Chat / Group" Creator */}
      {showNewChat ? (
        <Card className="glass-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-1">
              <button
                type="button"
                onClick={() => setNewChatMode("direct")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                  newChatMode === "direct" ? "bg-lime text-[#071112]" : "text-[var(--muted)]"
                }`}
              >
                Direct Message
              </button>
              <button
                type="button"
                onClick={() => setNewChatMode("group")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                  newChatMode === "group" ? "bg-lime text-[#071112]" : "text-[var(--muted)]"
                }`}
              >
                Private Group
              </button>
            </div>
            <Input
              value={dirQuery}
              onChange={(e) => setDirQuery(e.target.value)}
              placeholder="Search members..."
              className="h-9 w-full sm:w-64"
            />
          </div>

          {newChatMode === "group" ? (
            <form onSubmit={createGroup} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Input
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                placeholder="Private group name (e.g. Founders Circle)"
                className="flex-1"
              />
              <Button type="submit" variant="lime" disabled={creatingChat || selectedGroupIds.length === 0}>
                {creatingChat ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Create Group ({selectedGroupIds.length})
              </Button>
            </form>
          ) : null}

          <div className="mt-4 grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {directory.length === 0 ? (
              <p className="col-span-full py-4 text-center text-xs text-[var(--muted)]">
                No other discoverable members found yet. Invite your teammates to join Vestrio!
              </p>
            ) : (
              directory.map((m) => {
                const checked = selectedGroupIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={creatingChat}
                    onClick={() => {
                      if (newChatMode === "direct") {
                        void startDirect(m.id);
                      } else {
                        setSelectedGroupIds((prev) =>
                          prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id],
                        );
                      }
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      checked
                        ? "border-lime bg-lime/15"
                        : "border-[var(--border)] bg-[var(--surface-2)]/40 hover:border-lime/40"
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime/15 text-[11px] font-bold text-lime">
                      {getInitials(m.full_name || m.username)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{m.full_name || m.username || "Member"}</p>
                      <p className="truncate text-[10px] text-[var(--muted)]">{m.headline || "Vestrio Builder"}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>
      ) : null}

      {conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No chat rooms available yet"
          description="Create a team workspace or start a direct chat to begin messaging securely."
        />
      ) : (
        <Card className="glass-card grid h-[640px] overflow-hidden md:grid-cols-3">
          {/* Left Room Sidebar */}
          <div
            className={`flex flex-col border-r border-[var(--border)] ${
              mobileShowChat ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="flex-1 overflow-y-auto">
              {communityRooms.length > 0 ? (
                <div>
                  <p className="px-4 pb-1 pt-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-lime">
                    Open Lounge
                  </p>
                  <div className="divide-y divide-[var(--border)]/50">
                    {communityRooms.map(renderConvButton)}
                  </div>
                </div>
              ) : null}

              {teamRooms.length > 0 ? (
                <div>
                  <p className="border-t border-[var(--border)] px-4 pb-1 pt-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-lime">
                    My Teams (Private)
                  </p>
                  <div className="divide-y divide-[var(--border)]/50">
                    {teamRooms.map(renderConvButton)}
                  </div>
                </div>
              ) : null}

              {directAndGroupRooms.length > 0 ? (
                <div>
                  <p className="border-t border-[var(--border)] px-4 pb-1 pt-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                    Direct &amp; Groups
                  </p>
                  <div className="divide-y divide-[var(--border)]/50">
                    {directAndGroupRooms.map(renderConvButton)}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Active Conversation */}
          <div
            className={`flex min-w-0 flex-col md:col-span-2 ${
              mobileShowChat ? "flex" : "hidden md:flex"
            }`}
          >
            {selectedConv ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="md:hidden"
                      onClick={() => setMobileShowChat(false)}
                      aria-label="Back to chats"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate font-display text-sm font-bold">{getTitle(selectedConv)}</h2>
                        <Badge variant={selectedConv.type === "community" ? "lime" : "muted"}>
                          {selectedConv.type === "community"
                            ? "All Members"
                            : selectedConv.type === "team_group"
                              ? "Team Only"
                              : selectedConv.type === "group"
                                ? "Private Group"
                                : "Private DM"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="relative w-36 sm:w-48">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                    <input
                      type="search"
                      value={msgSearch}
                      onChange={(e) => setMsgSearch(e.target.value)}
                      placeholder="Search chat..."
                      aria-label="Search messages"
                      className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 pl-8 pr-2 text-xs text-[var(--fg)] focus:border-lime focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {loadingMsgs ? (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-lime" />
                      Decrypting messages...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <ShieldCheck className="h-8 w-8 text-lime/60" />
                      <p className="mt-3 text-sm font-medium text-[var(--fg)]">
                        {msgSearch ? "No matching messages found" : "Start the conversation"}
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
                        Every message in this room is encrypted with AES-256-GCM before storage.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const mine = msg.sender_id === currentUserId;
                      return (
                        <div
                          key={msg.id}
                          className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}
                        >
                          {!mine && selectedConv.type !== "direct" ? (
                            <span className="mb-1 px-1 text-[10px] font-semibold text-lime">
                              {getSenderName(msg)}
                            </span>
                          ) : null}
                          <div className={`flex items-end gap-1.5 ${mine ? "flex-row-reverse" : "flex-row"}`}>
                            <div
                              className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                                mine
                                  ? "bg-lime text-[#071112]"
                                  : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg)]"
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                              <p
                                className={`mt-1 text-[10px] ${
                                  mine ? "text-[#071112]/70" : "text-[var(--muted)]"
                                }`}
                              >
                                {formatRelativeDate(msg.created_at)}
                              </p>
                            </div>
                            {mine ? (
                              <button
                                type="button"
                                onClick={() => void deleteMessage(msg.id)}
                                aria-label="Delete message"
                                className="rounded-lg p-1 text-[var(--muted)] opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form onSubmit={sendMessage} className="flex gap-2 border-t border-[var(--border)] p-3">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${getTitle(selectedConv)}...`}
                    maxLength={4000}
                    aria-label="Message body"
                  />
                  <Button type="submit" variant="lime" disabled={sending || !draft.trim()}>
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </>
            ) : null}
          </div>
        </Card>
      )}
    </div>
  );
}
