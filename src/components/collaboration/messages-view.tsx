"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { MessageSquare, Send, Loader2, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeDate } from "@/lib/utils/format";

interface ConversationItem {
  id: string;
  type: string;
  title: string | null;
  last_message_at: string | null;
  conversation_members: Array<{
    user_id: string;
    profiles: { id: string; full_name: string } | null;
  }>;
}

interface MessageItem {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  profiles?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null;
}

export function MessagesView({ currentUserId }: { currentUserId: string }) {
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get("c");

  const [conversations, setConversations] = React.useState<ConversationItem[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(initialConvId);
  const [messages, setMessages] = React.useState<MessageItem[]>([]);
  const [draft, setDraft] = React.useState("");
  const [loadingList, setLoadingList] = React.useState(true);
  const [sending, setSending] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/conversations")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.ok) {
          const list = (json.data || []) as ConversationItem[];
          setConversations(list);
          setSelectedId((prev) => prev || list[0]?.id || null);
        }
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (!selectedId) return;
    fetch(`/api/v1/conversations/${selectedId}/messages`)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setMessages(json.data || []);
      });

    // Subscribe to Supabase Realtime updates (strictly filtered by RLS + conversation_id)
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`conv:${selectedId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${selectedId}`,
        },
        (payload) => {
          const incoming = payload.new as MessageItem;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedId]);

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
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not send message.");
        return;
      }
      setDraft("");
      setMessages((prev) => (prev.some((m) => m.id === json.data.id) ? prev : [...prev, json.data]));
    } finally {
      setSending(false);
    }
  };

  const getTitle = (conv: ConversationItem) => {
    if (conv.title) return conv.title;
    const other = conv.conversation_members.find((m) => m.user_id !== currentUserId);
    return other?.profiles?.full_name || "Direct message";
  };

  const selectedConv = conversations.find((c) => c.id === selectedId) ?? null;

  const getSenderName = (msg: MessageItem) => {
    const prof = Array.isArray(msg.profiles) ? msg.profiles[0] : msg.profiles;
    if (prof?.full_name) return prof.full_name;
    const member = selectedConv?.conversation_members.find((m) => m.user_id === msg.sender_id);
    return member?.profiles?.full_name || "Member";
  };

  if (loadingList) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Loading inbox...
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare className="h-6 w-6" />}
        title="No private conversations yet"
        description="Connect with a builder or founder to start a private, RLS-protected realtime conversation."
      />
    );
  }

  return (
    <Card className="grid min-h-[540px] overflow-hidden md:grid-cols-3">
      <div className="border-b border-[var(--border)] md:border-b-0 md:border-r">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          <span>Conversations</span>
          <Lock className="h-3.5 w-3.5 text-lime" />
        </div>
        <div className="divide-y divide-[var(--border)]">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => setSelectedId(conv.id)}
              className={`flex w-full flex-col items-start px-4 py-3.5 text-left transition-colors cursor-pointer ${
                selectedId === conv.id ? "bg-lime/10" : "hover:bg-[var(--surface-2)]/60"
              }`}
            >
              <span className="font-display text-sm font-semibold">{getTitle(conv)}</span>
              <span className="mt-0.5 text-[11px] text-[var(--muted)]">
                {conv.type === "team_group" ? "Team chat" : "Direct"} · {formatRelativeDate(conv.last_message_at)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col md:col-span-2">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 max-h-[440px]">
          {messages.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              No messages yet. Say hello to start collaborating.
            </p>
          ) : (
            messages.map((msg) => {
              const mine = msg.sender_id === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                >
                  {!mine && selectedConv?.type === "team_group" ? (
                    <span className="mb-1 px-1 text-[10px] font-semibold text-lime">
                      {getSenderName(msg)}
                    </span>
                  ) : null}
                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                      mine
                        ? "bg-lime text-obsidian"
                        : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg)]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    <p
                      className={`mt-1 text-[10px] ${
                        mine ? "text-obsidian/70" : "text-[var(--muted)]"
                      }`}
                    >
                      {formatRelativeDate(msg.created_at)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={sendMessage}
          className="flex gap-2 border-t border-[var(--border)] p-3"
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a private message..."
            maxLength={4000}
            aria-label="Message body"
          />
          <Button type="submit" variant="lime" disabled={sending || !draft.trim()}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </Card>
  );
}
