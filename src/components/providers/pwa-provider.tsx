"use client";

import * as React from "react";
import { brandConfig } from "@/lib/config/brand";
import { WifiOff, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

export function PwaProvider() {
  const isOnline = React.useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot,
  );
  const isOffline = !isOnline;
  const [installEvent, setInstallEvent] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedInstall, setDismissedInstall] = React.useState(false);

  React.useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    if (brandConfig.pwaEnabled && "serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          // Non-fatal; app works fully without SW
        });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const triggerInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <>
      {isOffline ? (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-warning/40 bg-obsidian-elevated px-4 py-3 text-sm text-cloud shadow-xl"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-warning" />
          <span>You are offline. Private data is not cached for security.</span>
        </div>
      ) : null}

      {installEvent && !dismissedInstall && !isOffline ? (
        <div className="fixed bottom-4 right-4 z-40 flex max-w-xs items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl">
          <div className="flex-1">
            <p className="font-display text-sm font-semibold">Install {brandConfig.name}</p>
            <p className="text-xs text-[var(--muted)]">Fast access on desktop or Android.</p>
          </div>
          <Button variant="lime" size="sm" onClick={triggerInstall}>
            <Download className="h-3.5 w-3.5" />
            Install
          </Button>
          <button
            type="button"
            onClick={() => setDismissedInstall(true)}
            aria-label="Dismiss install prompt"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </>
  );
}
