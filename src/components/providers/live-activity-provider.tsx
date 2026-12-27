"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

type AlertPermission = "default" | "granted" | "denied" | "unsupported";

interface LiveActivityContextValue {
  unreadNotifications: number;
  unreadMessages: number;
  clearMessageBadge: () => void;
  decrementNotificationBadge: () => void;
  alertPermission: AlertPermission;
  requestBrowserAlerts: () => Promise<void>;
}

const LiveActivityContext = React.createContext<LiveActivityContextValue>({
  unreadNotifications: 0,
  unreadMessages: 0,
  clearMessageBadge: () => {},
  decrementNotificationBadge: () => {},
  alertPermission: "unsupported",
  requestBrowserAlerts: async () => {},
});

function getInitialPermission(): AlertPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export function LiveActivityProvider({
  userId,
  initialUnreadNotifications,
  children,
}: {
  userId: string;
  initialUnreadNotifications: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [unreadNotifications, setUnreadNotifications] = React.useState(initialUnreadNotifications);
  const [unreadMessages, setUnreadMessages] = React.useState(0);
  const [alertPermission, setAlertPermission] = React.useState<AlertPermission>("unsupported");

  // Keep latest active route inside refs so Realtime listener doesn't churn/reconnect
  const pathnameRef = React.useRef(pathname);
  const activeConvRef = React.useRef<string | null>(searchParams.get("c"));

  React.useEffect(() => {
    pathnameRef.current = pathname;
    activeConvRef.current = searchParams.get("c");
  }, [pathname, searchParams]);

  React.useEffect(() => {
    const syncPerm = () => setAlertPermission(getInitialPermission());
    const t = window.setTimeout(syncPerm, 0);
    return () => window.clearTimeout(t);
  }, []);

  const showOsNotification = React.useCallback(
    (title: string, body: string, href?: string | null) => {
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (Notification.permission !== "granted" || !document.hidden) return;
      try {
        const n = new Notification(title, {
          body,
          icon: "/icons/vestrio-mark.svg",
          tag: href || title,
        });
        n.onclick = () => {
          window.focus();
          if (href) router.push(href);
          n.close();
        };
      } catch {
        // Ignore restricted browser notification contexts
      }
    },
    [router],
  );

  React.useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !userId) return;

    const channel = supabase
      .channel(`vestrio-live:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const notif = payload.new as { title?: string; body?: string; href?: string | null; type?: string };
          setUnreadNotifications((c) => c + 1);

          const title = notif.title || "New Vestrio update";
          const body = notif.body || "Tap to open.";
          const href = notif.href || "/notifications";

          // Avoid duplicate pop-up when user is already looking at the exact target chat
          const onTargetChat =
            notif.type === "new_message" &&
            pathnameRef.current === "/messages" &&
            Boolean(activeConvRef.current && href.includes(activeConvRef.current));

          if (!onTargetChat || document.hidden) {
            toast(title, {
              description: body,
              action: {
                label: "Open",
                onClick: () => router.push(href),
              },
            });
            showOsNotification(title, body, href);
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const msg = payload.new as { sender_id?: string; conversation_id?: string };
          if (!msg.conversation_id || msg.sender_id === userId) return;

          const viewingThisChat =
            (pathnameRef.current === "/messages" && activeConvRef.current === msg.conversation_id) ||
            pathnameRef.current.startsWith("/workspaces/");

          if (!viewingThisChat) {
            setUnreadMessages((c) => c + 1);
            // Privacy-safe alert: never expose raw encrypted envelope text
            toast("New encrypted message", {
              description: "Tap Open to view your conversation.",
              action: {
                label: "Open",
                onClick: () => router.push(`/messages?c=${msg.conversation_id}`),
              },
            });
            showOsNotification(
              "New message on Vestrio",
              "You received an encrypted message.",
              `/messages?c=${msg.conversation_id}`,
            );
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, router, showOsNotification]);

  const requestBrowserAlerts = React.useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Browser desktop alerts are not supported on this device.");
      return;
    }
    const result = await Notification.requestPermission();
    setAlertPermission(result);
    if (result === "granted") {
      toast.success("Live pop-up alerts enabled for background tabs.");
    } else if (result === "denied") {
      toast.error("Notifications were blocked in browser settings.");
    }
  }, []);

  const clearMessageBadge = React.useCallback(() => setUnreadMessages(0), []);
  const decrementNotificationBadge = React.useCallback(
    () => setUnreadNotifications((c) => Math.max(0, c - 1)),
    [],
  );

  return (
    <LiveActivityContext.Provider
      value={{
        unreadNotifications,
        unreadMessages,
        clearMessageBadge,
        decrementNotificationBadge,
        alertPermission,
        requestBrowserAlerts,
      }}
    >
      {children}
    </LiveActivityContext.Provider>
  );
}

export function useLiveActivity() {
  return React.useContext(LiveActivityContext);
}
