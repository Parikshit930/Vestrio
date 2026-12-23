"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Rocket,
  Users,
  Sparkles,
  FileText,
  UserPlus,
  MessageSquare,
  Briefcase,
  Bell,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
  Plus,
} from "lucide-react";
import { VestrioLogo } from "@/components/brand/vestrio-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";

interface AppShellProps {
  children: React.ReactNode;
  user: {
    fullName: string;
    email: string | null;
    avatarUrl: string | null;
    isStaff: boolean;
    unreadNotifications?: number;
  };
}

const APP_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/startups", label: "Startups", icon: Rocket },
  { href: "/builders", label: "Builders", icon: Users },
  { href: "/matches", label: "Matches", icon: Sparkles },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/connections", label: "Connections", icon: UserPlus },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/workspaces", label: "Workspaces", icon: Briefcase },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const handleLogout = async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut({ scope: "local" });
    }
    // Notify service worker to clear any cached assets safely on logout
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHES" });
    }
    router.replace("/");
    router.refresh();
  };

  const handleBrandRefresh = () => {
    setSidebarOpen(false);
    router.refresh();
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-5">
        <Link href="/dashboard" onClick={handleBrandRefresh} className="focus-visible:rounded-lg">
          <VestrioLogo size="sm" />
        </Link>
        <button
          type="button"
          className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-3">
        <Button asChild variant="lime" size="sm" className="w-full justify-center">
          <Link href="/startups/new" onClick={() => setSidebarOpen(false)}>
            <Plus className="h-4 w-4" />
            New Startup
          </Link>
        </Button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Workspace navigation">
        {APP_LINKS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isNotif = item.href === "/notifications";
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-lime/15 text-lime"
                  : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]",
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {isNotif && (user.unreadNotifications ?? 0) > 0 ? (
                <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-obsidian">
                  {user.unreadNotifications}
                </span>
              ) : null}
            </Link>
          );
        })}

        {user.isStaff ? (
          <Link
            href="/admin"
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "mt-4 flex items-center gap-3 rounded-xl border border-warning/30 px-3 py-2.5 text-sm font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-warning/15 text-warning"
                : "text-warning/85 hover:bg-warning/10",
            )}
          >
            <Shield className="h-4 w-4 shrink-0" />
            <span>Admin Console</span>
          </Link>
        ) : null}
      </nav>

      <div className="border-t border-[var(--border)] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-xs font-bold text-lime">
            {getInitials(user.fullName || user.email)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[var(--fg)]">
              {user.fullName || "Vestrio Member"}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{user.email || "Signed in"}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="flex-1"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[var(--bg)]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] backdrop-blur-md lg:block lg:sticky lg:top-0 lg:h-dvh">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[var(--border)] bg-[var(--surface)]">
            {navContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <header className="glass-nav sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link href="/dashboard" onClick={handleBrandRefresh} className="focus-visible:rounded-lg">
              <VestrioLogo size="sm" />
            </Link>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button asChild variant="ghost" size="icon" aria-label="Notifications">
              <Link href="/notifications">
                <Bell className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
