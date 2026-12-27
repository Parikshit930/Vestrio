"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink, Loader2, Send, MessageSquare, ShieldCheck, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeDate } from "@/lib/utils/format";

interface ChatMessage {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  profiles?: { full_name?: string | null } | Array<{ full_name?: string | null }> | null;
}

interface TeamChatPanelProps {
  conversationId: string | null;
  currentUserId: string;
  workspaceName: string;
  memberNames: Record<string, string>;
}

export function TeamChatPanel({
  conversationId,
  currentUserId,
  workspaceName,
  memberNames,
}: TeamChatPanelProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [loading, setLoading] = React.useState(Boolean(conversationId));
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  const loadDecrypted = React.useCallback(async (convId: string) => {
    try {
      const res = await fetch(`/api/v1/conversations/${convId}/messages`);
      const json = (await res.json()) as { ok?: boolean; data?: ChatMessage[] };
      if (json.ok && Array.isArray(json.data)) {
        setMessages(json.data);
      }
    } catch {
      // ignore transient poll hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!conversationId) return;
    let active = true;
    let refreshTimer: number | null = null;

    fetch(`/api/v1/conversations/${conversationId}/messages`)
      .then((res) => res.json())
      .then((json: { ok?: boolean; data?: ChatMessage[] }) => {
        if (active && json.ok && Array.isArray(json.data)) {
          setMessages(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    // Realtime broadcasts only encrypted envelopes; re-fetch decrypted messages via HTTPS.
    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      ? supabase
          .channel(`team-chat:${conversationId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "messages",
              filter: `conversation_id=eq.${conversationId}`,
            },
            () => {
              if (refreshTimer) window.clearTimeout(refreshTimer);
              refreshTimer = window.setTimeout(() => {
                if (active) void loadDecrypted(conversationId);
              }, 120);
            },
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [conversationId, loadDecrypted]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversationId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/v1/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: ChatMessage;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        toast.error(json.error?.message || "Could not send message.");
        return;
      }
      setDraft("");
      setMessages((prev) => (prev.some((m) => m.id === json.data!.id) ? prev : [...prev, json.data!]));
    } catch {
      toast.error("Network error sending message.");
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!conversationId) return;
    const res = await fetch(`/api/v1/conversations/${conversationId}/messages/${messageId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      toast.success("Message deleted.");
    }
  };

  if (!conversationId) {
    return (
      <Card className="glass-card p-8 text-center">
        <MessageSquare className="mx-auto h-7 w-7 text-lime" />
        <h3 className="mt-3 font-display text-lg font-semibold">Team Chat Unavailable</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Refresh the page to initialize your private encrypted workspace chat room.
        </p>
      </Card>
    );
  }

  const resolveSender = (msg: ChatMessage) => {
    const prof = Array.isArray(msg.profiles) ? msg.profiles[0] : msg.profiles;
    return prof?.full_name || memberNames[msg.sender_id] || "Team Member";
  };

  return (
    <Card className="glass-card flex h-[540px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-lime" />
          <div>
            <h2 className="font-display text-sm font-semibold">{workspaceName} Team Chat</h2>
            <p className="text-[11px] text-[var(--muted)]">
              Team members only · AES-256-GCM encrypted
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/messages?c=${conversationId}`}>
            <ExternalLink className="h-3.5 w-3.5" />
            Open in Chat Hub
          </Link>
        </Button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-lime" />
            Decrypting team messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <MessageSquare className="h-8 w-8 text-lime/60" />
            <p className="mt-3 text-sm font-medium text-[var(--fg)]">No messages yet</p>
            <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
              Every message here is encrypted with AES-256-GCM and visible only to your team members.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const mine = msg.sender_id === currentUserId;
            return (
              <div key={msg.id} className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
                {!mine ? (
                  <span className="mb-1 px-1 text-[10px] font-semibold text-lime">
                    {resolveSender(msg)}
                  </span>
                ) : null}
                <div className={`flex items-end gap-1.5 ${mine ? "flex-row-reverse" : "flex-row"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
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
          placeholder={`Message ${workspaceName}...`}
          maxLength={4000}
          aria-label="Team chat message"
        />
        <Button type="submit" variant="lime" disabled={sending || !draft.trim()}>
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </Card>
  );
}
