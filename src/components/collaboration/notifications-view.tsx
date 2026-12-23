"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeDate } from "@/lib/utils/format";

interface NotifRow {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  is_read: boolean;
  created_at: string;
}

export function NotificationsView() {
  const [items, setItems] = React.useState<NotifRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/v1/notifications");
      const json = await res.json();
      if (json.ok) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/notifications")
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

  const markAll = async () => {
    const res = await fetch("/api/v1/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) {
      toast.success("All notifications marked as read.");
      load();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Loading notifications...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.some((i) => !i.is_read) ? (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={markAll}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="Updates about connection requests, startup applications, messages, tasks, and security events appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card key={n.id} className={!n.is_read ? "border-lime/40 bg-lime/5" : ""}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="font-display text-sm font-semibold">{n.title}</p>
                  {n.body ? <p className="mt-1 text-xs text-[var(--muted)]">{n.body}</p> : null}
                  <p className="mt-1.5 text-[10px] text-[var(--muted)]">
                    {formatRelativeDate(n.created_at)}
                  </p>
                </div>
                {n.href && n.href.startsWith("/") && !n.href.startsWith("//") ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={n.href}>Open</Link>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
