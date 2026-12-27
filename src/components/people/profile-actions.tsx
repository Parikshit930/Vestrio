"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MessageSquare, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProfileActions({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<"chat" | "connect" | null>(null);

  const startChat = async () => {
    setBusy("chat");
    try {
      const res = await fetch("/api/v1/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "direct", recipientId: memberId }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { id?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data?.id) {
        toast.error(json.error?.message || "Unable to open chat.");
        return;
      }
      router.push(`/messages?c=${json.data.id}`);
    } finally {
      setBusy(null);
    }
  };

  const connect = async () => {
    setBusy("connect");
    try {
      const res = await fetch("/api/v1/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: memberId, requestType: "connection" }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Could not send request.");
        return;
      }
      toast.success("Connection request sent.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="lime" size="sm" disabled={busy !== null} onClick={() => void startChat()}>
        {busy === "chat" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageSquare className="h-3.5 w-3.5" />}
        Message
      </Button>
      <Button type="button" variant="outline" size="sm" disabled={busy !== null} onClick={() => void connect()}>
        {busy === "connect" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
        Connect
      </Button>
    </div>
  );
}
