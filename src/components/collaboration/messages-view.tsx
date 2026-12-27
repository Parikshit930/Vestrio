"use client";

import * as React from "react";
import Link from "next/link";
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
import { Button } from "@/components/ui/button";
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
  const [showMembers, setShowMembers] = React.useState(false);
  const [messages, setMessages] = React.useState<MessageItem[]>([]);
  const [loadingMsgs, setLoadingMsgs] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [typingLabel, setTypingLabel] = React.useState<string | null>(null);
  const typingChannelRef = React.useRef<ReturnType<NonNullable<ReturnType<typeof createBrowserSupabaseClient>>["channel"]> | null>(null);
  const lastTypingSentRef = React.useRef(0);
  const [msgSearch, setMsgSearch] = React.useState("");
  const [showSearch, setShowSearch] = React.useState(false);
  const [loadingList, setLoadingList] = React.useState(true);
  const [sending, setSending] = React.useState(false);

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
      // ignore transient sync hiccup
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

    const supabase = createBrowserSupabaseClient();
    let clearTypingTimer: number | null = null;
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
              }, 100);
            },
          )
          .on("broadcast", { event: "typing" }, (event) => {
            const payload = event.payload as { userId?: string } | undefined;
            if (!active || !payload?.userId || payload.userId === currentUserId) return;
            setTypingLabel("Someone is typing...");
            if (clearTypingTimer) window.clearTimeout(clearTypingTimer);
            clearTypingTimer = window.setTimeout(() => {
              if (active) setTypingLabel(null);
            }, 2200);
          })
          .subscribe()
      : null;
    typingChannelRef.current = channel;

    return () => {
      active = false;
      typingChannelRef.current = null;
      window.clearTimeout(timer);
      if (refreshTimer) window.clearTimeout(refreshTimer);
      if (clearTypingTimer) window.clearTimeout(clearTypingTimer);
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [selectedId, msgSearch, fetchMessages, currentUserId]);

  React.useEffect(() => {
    if (!msgSearch) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, msgSearch]);

  React.useEffect(() => {
    if (!showNewChat) return;
    let active = true;
    const t = window.setTimeout(() => {
      const qs = dirQuery.trim() ? `?q=${encodeURIComponent(dirQuery.trim())}` : "";
      fetch(`/api/v1/conversations/directory${qs}`)
        .then((r) => r.json())
        .then((json: { ok?: boolean; data?: DirectoryMember[] }) => {
          if (active && json.ok && Array.isArray(json.data)) setDirectory(json.data);
        })
        .catch(() => {});
    }, 180);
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
      const json = (await res.json()) as { ok?: boolean; data?: MessageItem; error?: { message?: string } };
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
    const res = await fetch(`/api/v1/conversations/${selectedId}/messages/${messageId}`, { method: "DELETE" });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      toast.success("Message deleted.");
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
      toast.error("Enter a group name and select at least one member.");
      return;
    }
    setCreatingChat(true);
    try {
      const res = await fetch("/api/v1/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "group", title: groupTitle.trim(), memberIds: selectedGroupIds }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { id?: string }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.id) {
        toast.error(json.error?.message || "Unable to create group.");
        return;
      }
      toast.success("Private group created.");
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
    const Icon = conv.type === "community" ? Globe : conv.type === "direct" ? Lock : Users;
    return (
      <button
        key={conv.id}
        type="button"
        onClick={() => {
          setSelectedId(conv.id);
          setMsgSearch("");
          setShowSearch(false);
          setShowMembers(false);
          setMobileShowChat(true);
        }}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
          active ? "bg-lime/14 text-[var(--fg)]" : "hover:bg-[var(--surface-2)]/60"
        }`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
            active ? "bg-lime/20 text-lime" : "bg-[var(--surface-2)] text-[var(--muted)]"
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold">{getTitle(conv)}</span>
            {conv.last_message_at ? (
              <span className="shrink-0 text-[10px] text-[var(--muted)]">
                {formatRelativeDate(conv.last_message_at)}
              </span>
            ) : null}
          </div>
          <p className="truncate text-[11px] text-[var(--muted)]">
            {conv.type === "community"
              ? "Open lounge"
              : conv.type === "team_group"
                ? `Team · ${conv.memberCount ?? conv.conversation_members.length} members`
                : conv.type === "group"
                  ? `Group · ${conv.memberCount ?? conv.conversation_members.length} members`
                  : "Direct message"}
          </p>
        </div>
      </button>
    );
  };

  if (loadingList) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Loading chat...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Minimal clean header strip (no heavy nested boxes) */}
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-lime">
          <ShieldCheck className="h-3.5 w-3.5" />
          {encryptionMode === "aes-256-gcm" ? "AES-256-GCM Encrypted" : "HTTPS Protected"}
        </span>
        <Button type="button" variant="lime" size="sm" onClick={() => setShowNewChat((v) => !v)}>
          {showNewChat ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showNewChat ? "Close" : "New Chat"}
        </Button>
      </div>

      {/* Inline New Chat / Group picker */}
      {showNewChat ? (
        <div className="rounded-2xl bg-[var(--surface-solid)] p-4 border border-[var(--border)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-[var(--surface-2)]/70 p-0.5">
              {(["direct", "group"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setNewChatMode(m)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                    newChatMode === m ? "bg-lime text-[#071112]" : "text-[var(--muted)]"
                  }`}
                >
                  {m === "direct" ? "Direct" : "New Group"}
                </button>
              ))}
            </div>
            <input
              value={dirQuery}
              onChange={(e) => setDirQuery(e.target.value)}
              placeholder="Search people..."
              className="h-8 w-full rounded-lg bg-[var(--surface-2)]/70 px-3 text-xs text-[var(--fg)] focus:outline-none focus:ring-1 focus:ring-lime sm:w-56"
            />
          </div>

          {newChatMode === "group" ? (
            <form onSubmit={createGroup} className="flex flex-col gap-2 sm:flex-row">
              <input
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                placeholder="Group name..."
                className="h-9 flex-1 rounded-lg bg-[var(--surface-2)]/70 px-3 text-sm text-[var(--fg)] focus:outline-none focus:ring-1 focus:ring-lime"
              />
              <Button type="submit" variant="lime" size="sm" disabled={creatingChat || selectedGroupIds.length === 0}>
                Create ({selectedGroupIds.length})
              </Button>
            </form>
          ) : null}

          <div className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {directory.length === 0 ? (
              <p className="col-span-full py-3 text-center text-xs text-[var(--muted)]">
                No other members found yet.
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
                      if (newChatMode === "direct") void startDirect(m.id);
                      else
                        setSelectedGroupIds((prev) =>
                          prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id],
                        );
                    }}
                    className={`flex items-center gap-2.5 rounded-xl p-2 text-left transition-colors cursor-pointer ${
                      checked ? "bg-lime/20" : "hover:bg-[var(--surface-2)]/70"
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime/15 text-[11px] font-bold text-lime">
                      {getInitials(m.full_name || m.username)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{m.full_name || m.username || "Member"}</p>
                      <p className="truncate text-[10px] text-[var(--muted)]">{m.headline || "Builder"}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      {conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No chats yet"
          description="Create a team or start a direct message to collaborate."
        />
      ) : (
        /* Single flat borderless-interior split pane (Linear / Slack feel, zero box soup) */
        <div className="grid h-[calc(100dvh-230px)] min-h-[480px] max-h-[720px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] md:grid-cols-[280px_1fr]">
          {/* Room Sidebar */}
          <div className={`flex flex-col border-r border-[var(--border)] p-2 ${mobileShowChat ? "hidden md:flex" : "flex"}`}>
            <div className="flex-1 space-y-4 overflow-y-auto px-1 py-1">
              {communityRooms.length > 0 ? (
                <div>
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-lime/90">
                    Lounge
                  </p>
                  <div className="space-y-0.5">{communityRooms.map(renderConvButton)}</div>
                </div>
              ) : null}
              {teamRooms.length > 0 ? (
                <div>
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-lime/90">
                    Teams
                  </p>
                  <div className="space-y-0.5">{teamRooms.map(renderConvButton)}</div>
                </div>
              ) : null}
              {directAndGroupRooms.length > 0 ? (
                <div>
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                    Messages
                  </p>
                  <div className="space-y-0.5">{directAndGroupRooms.map(renderConvButton)}</div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Active Chat Column */}
          <div className={`relative flex min-w-0 flex-col ${mobileShowChat ? "flex" : "hidden md:flex"}`}>
            {selectedConv ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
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
                      <h2 className="truncate font-display text-sm font-bold">{getTitle(selectedConv)}</h2>
                      <p className="text-[11px] text-[var(--muted)]">
                        {selectedConv.type === "community"
                          ? "All Vestrio members"
                          : selectedConv.type === "team_group"
                            ? "Private team members only"
                            : selectedConv.type === "group"
                              ? "Private group"
                              : "Private direct chat"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {showSearch ? (
                      <input
                        autoFocus
                        type="search"
                        value={msgSearch}
                        onChange={(e) => setMsgSearch(e.target.value)}
                        placeholder="Search..."
                        className="h-8 w-32 rounded-lg bg-[var(--surface-2)]/80 px-2.5 text-xs text-[var(--fg)] focus:outline-none focus:ring-1 focus:ring-lime sm:w-44"
                      />
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setShowSearch((v) => !v);
                        if (showSearch) setMsgSearch("");
                      }}
                      aria-label="Search messages"
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowMembers((v) => !v)}
                      aria-label="View members"
                      title="View members"
                    >
                      <Users className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Collapsible Members List (click any member to view full profile!) */}
                {showMembers ? (
                  <div className="flex flex-wrap gap-2 border-b border-[var(--border)] bg-[var(--surface-2)]/30 px-4 py-2.5">
                    {selectedConv.conversation_members.map((m) => (
                      <Link
                        key={m.user_id}
                        href={`/people/${m.user_id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] hover:text-lime transition-colors"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lime/20 text-[9px] font-bold text-lime">
                          {getInitials(m.profiles?.full_name || "M")}
                        </span>
                        {m.profiles?.full_name || "Member"}
                      </Link>
                    ))}
                  </div>
                ) : null}

                {/* Messages Stream */}
                <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
                  {loadingMsgs ? (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-lime" />
                      Loading messages...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <ShieldCheck className="h-7 w-7 text-lime/60" />
                      <p className="mt-2.5 text-sm font-medium">
                        {msgSearch ? "No matching messages" : "Say hello"}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Messages are encrypted with AES-256-GCM.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const mine = msg.sender_id === currentUserId;
                      return (
                        <div key={msg.id} className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
                          {!mine && selectedConv.type !== "direct" ? (
                            <Link
                              href={`/people/${msg.sender_id}`}
                              className="mb-0.5 px-1 text-[10px] font-semibold text-lime hover:underline"
                            >
                              {getSenderName(msg)}
                            </Link>
                          ) : null}
                          <div className={`flex items-end gap-1 ${mine ? "flex-row-reverse" : "flex-row"}`}>
                            <div
                              className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                                mine
                                  ? "bg-lime text-[#071112] rounded-br-sm"
                                  : "bg-[var(--surface-2)] text-[var(--fg)] rounded-bl-sm"
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                              <p className={`mt-0.5 text-[10px] ${mine ? "text-[#071112]/65" : "text-[var(--muted)]"}`}>
                                {formatRelativeDate(msg.created_at)}
                              </p>
                            </div>
                            {mine ? (
                              <button
                                type="button"
                                onClick={() => void deleteMessage(msg.id)}
                                aria-label="Delete message"
                                className="rounded p-1 text-[var(--muted)] opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                  {typingLabel ? (
                    <p className="px-1 text-[11px] italic text-lime">{typingLabel}</p>
                  ) : null}
                  <div ref={bottomRef} />
                </div>

                {/* Single clean borderless composer */}
                <form
                  onSubmit={sendMessage}
                  className="flex items-center gap-2 border-t border-[var(--border)] px-3 py-2.5"
                >
                  <input
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      const now = Date.now();
                      if (typingChannelRef.current && now - lastTypingSentRef.current > 1500) {
                        lastTypingSentRef.current = now;
                        void typingChannelRef.current.send({
                          type: "broadcast",
                          event: "typing",
                          payload: { userId: currentUserId },
                        });
                      }
                    }}
                    placeholder={`Message ${getTitle(selectedConv)}...`}
                    maxLength={4000}
                    aria-label="Message body"
                    className="h-10 flex-1 rounded-full bg-[var(--surface-2)]/80 px-4 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-lime"
                  />
                  <Button
                    type="submit"
                    variant="lime"
                    size="icon"
                    className="h-10 w-10 rounded-full shrink-0"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
