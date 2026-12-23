"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus, Check, X, MessageSquare, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeDate, humanizeEnum } from "@/lib/utils/format";

interface ConnRow {
  id: string;
  requester_id: string;
  recipient_id: string;
  request_type: string;
  message: string;
  status: string;
  updated_at: string;
  requester: { id: string; full_name: string; headline: string } | null;
  recipient: { id: string; full_name: string; headline: string } | null;
}

export function ConnectionsView({ currentUserId }: { currentUserId: string }) {
  const router = useRouter();
  const [items, setItems] = React.useState<ConnRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/v1/connections");
      const json = await res.json();
      if (json.ok) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/connections")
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

  const respond = async (id: string, status: "accepted" | "rejected" | "withdrawn" | "blocked") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/v1/connections/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not update connection.");
        return;
      }
      toast.success(`Connection ${status}.`);
      load();
    } finally {
      setBusyId(null);
    }
  };

  const openChat = async (otherId: string) => {
    const res = await fetch("/api/v1/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientId: otherId }),
    });
    const json = await res.json();
    if (json.ok) router.push(`/messages?c=${json.data.id}`);
    else toast.error(json?.error?.message || "Unable to open chat.");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Loading connections...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<UserPlus className="h-6 w-6" />}
        title="No connections yet"
        description="Explore builders and founders to send connection requests and start collaborating."
        action={
          <Button asChild variant="lime" size="sm">
            <Link href="/builders">Explore Builders</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const isIncoming = item.recipient_id === currentUserId;
        const other = isIncoming ? item.requester : item.recipient;
        const otherId = isIncoming ? item.requester_id : item.recipient_id;
        return (
          <Card key={item.id}>
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.status === "accepted" ? "success" : item.status === "pending" ? "lime" : "muted"}>
                    {humanizeEnum(item.status)}
                  </Badge>
                  <span className="text-xs text-[var(--muted)]">
                    {isIncoming ? "Incoming" : "Outgoing"} · {formatRelativeDate(item.updated_at)}
                  </span>
                </div>
                <p className="mt-2 font-display text-base font-semibold">
                  {other?.full_name || "Vestrio Member"}
                </p>
                <p className="text-xs text-[var(--muted)]">{other?.headline || "Startup collaborator"}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {item.status === "pending" && isIncoming ? (
                  <>
                    <Button variant="lime" size="sm" disabled={busyId === item.id} onClick={() => respond(item.id, "accepted")}>
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </Button>
                    <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => respond(item.id, "rejected")}>
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                  </>
                ) : null}
                {item.status === "pending" && !isIncoming ? (
                  <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => respond(item.id, "withdrawn")}>
                    Cancel
                  </Button>
                ) : null}
                {item.status === "accepted" ? (
                  <Button variant="outline" size="sm" onClick={() => openChat(otherId)}>
                    <MessageSquare className="h-3.5 w-3.5" />
                    Message
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
