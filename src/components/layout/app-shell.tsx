"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  Rocket,
  Briefcase,
  MessageSquare,
  Megaphone,
  Video,
  Bell,
  Bookmark,
  Sparkles,
  FileText,
  UserPlus,
  Settings,
  HelpCircle,
  Shield,
  LogOut,
  Menu,
  X,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat2,
  BellRing,
} from "lucide-react";
import { VestrioLogo } from "@/components/brand/vestrio-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { CommandPalette } from "@/components/layout/command-palette";
import { Button } from "@/components/ui/button";
import { useLiveActivity } from "@/components/providers/live-activity-provider";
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

const PRIMARY_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/startups", label: "Startups", icon: Rocket },
  { href: "/workspaces", label: "My Teams", icon: Briefcase },
  { href: "/messages", label: "Chat", icon: MessageSquare },
  { href: "/pitching", label: "Pitching", icon: Megaphone },
  { href: "/meetings", label: "Meetings", icon: Video },
  { href: "/notifications", label: "Alerts", icon: Bell },
] as const;

const SECONDARY_LINKS = [
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/matches", label: "Matches", icon: Sparkles },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/connections", label: "Connections", icon: UserPlus },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help", label: "Help Centre", icon: HelpCircle },
] as const;

const MOBILE_BOTTOM_LINKS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/workspaces", label: "Teams", icon: Briefcase },
  { href: "/pitching", label: "Pitching", icon: Megaphone },
  { href: "/messages", label: "Chat", icon: MessageSquare },
] as const;

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const {
    unreadNotifications,
    unreadMessages,
    clearMessageBadge,
    alertPermission,
    requestBrowserAlerts,
  } = useLiveActivity();

  React.useEffect(() => {
    if (pathname === "/messages") clearMessageBadge();
  }, [pathname, clearMessageBadge]);

  const handleLogout = async (redirectTo = "/") => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut({ scope: "local" });
    }
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHES" });
    }
    if ("caches" in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      } catch {
        // Non-fatal: logout still proceeds even if Cache API is blocked
      }
    }
    router.replace(redirectTo);
    router.refresh();
  };

  const handleBrandRefresh = () => {
    setSidebarOpen(false);
    router.refresh();
  };

  const renderLink = (
    item: { href: string; label: string; icon: React.ComponentType<{ className?: string }> },
    isCollapsed: boolean,
  ) => {
    const Icon = item.icon;
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const badgeCount =
      item.href === "/notifications"
        ? unreadNotifications
        : item.href === "/messages"
          ? unreadMessages
          : 0;

    return (
      <Link
        key={item.href}
        href={item.href}
        title={isCollapsed ? item.label : undefined}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "relative flex items-center rounded-xl py-2 text-sm font-medium transition-colors",
          isCollapsed ? "justify-center px-2" : "justify-between px-3",
          active
            ? "bg-lime/15 text-lime"
            : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]",
        )}
      >
        <span className={cn("flex items-center", isCollapsed ? "gap-0" : "gap-3")}>
          <Icon className="h-4 w-4 shrink-0" />
          {!isCollapsed ? <span>{item.label}</span> : null}
        </span>
        {badgeCount > 0 ? (
          isCollapsed ? (
            <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-lime" />
          ) : (
            <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-[#071112]">
              {badgeCount > 99 ? "99+" : badgeCount}
            </span>
          )
        ) : null}
      </Link>
    );
  };

  const buildNavContent = (isCollapsed: boolean, isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-16 items-center border-b border-[var(--border)]",
          isCollapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <Link href="/dashboard" onClick={handleBrandRefresh} className="focus-visible:rounded-lg">
          <VestrioLogo size="sm" showText={!isCollapsed} />
        </Link>
        {isMobileDrawer ? (
          <button
            type="button"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)]"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !isCollapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)] cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {isCollapsed && !isMobileDrawer ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)] cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="space-y-2 p-3">
        <Button
          asChild
          variant="lime"
          size={isCollapsed ? "icon" : "sm"}
          className={cn(isCollapsed ? "mx-auto flex" : "w-full justify-center")}
          title={isCollapsed ? "Add Startup" : undefined}
        >
          <Link href="/startups/new" onClick={() => setSidebarOpen(false)}>
            <Plus className="h-4 w-4" />
            {!isCollapsed ? <span>Add Startup</span> : null}
          </Link>
        </Button>
        {!isCollapsed ? (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
            className="flex h-8 w-full items-center justify-between rounded-lg bg-[var(--surface-2)]/70 px-2.5 text-xs text-[var(--muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
          >
            <span>Quick jump...</span>
            <kbd className="rounded bg-[var(--bg)]/60 px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1" aria-label="Workspace navigation">
        {PRIMARY_LINKS.map((item) => renderLink(item, isCollapsed))}

        <div className="my-3 border-t border-[var(--border)]/70" />
        {!isCollapsed ? (
          <p className="px-3 pb-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]/80">
            More
          </p>
        ) : null}
        {SECONDARY_LINKS.map((item) => renderLink(item, isCollapsed))}

        {user.isStaff ? (
          <Link
            href="/admin"
            title={isCollapsed ? "Admin Console" : undefined}
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "mt-3 flex items-center rounded-xl border border-warning/30 py-2 text-sm font-medium transition-colors",
              isCollapsed ? "justify-center px-2" : "gap-3 px-3",
              pathname.startsWith("/admin")
                ? "bg-warning/15 text-warning"
                : "text-warning/85 hover:bg-warning/10",
            )}
          >
            <Shield className="h-4 w-4 shrink-0" />
            {!isCollapsed ? <span>Admin Console</span> : null}
          </Link>
        ) : null}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        {!isCollapsed && alertPermission === "default" ? (
          <button
            type="button"
            onClick={() => void requestBrowserAlerts()}
            className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-lime/12 px-2.5 py-1.5 text-[11px] font-semibold text-lime transition-colors hover:bg-lime/20 cursor-pointer"
          >
            <BellRing className="h-3.5 w-3.5" />
            Enable live tab pop-ups
          </button>
        ) : null}

        <div className={cn("flex items-center", isCollapsed ? "justify-center" : "gap-3 px-1")}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime/15 text-[11px] font-bold text-lime">
            {getInitials(user.fullName || user.email)}
          </div>
          {!isCollapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--fg)]">
                {user.fullName || "Vestrio Member"}
              </p>
              <p className="truncate text-[11px] text-[var(--muted)]">{user.email || "Signed in"}</p>
            </div>
          ) : null}
        </div>
        <div className={cn("mt-2.5 flex items-center gap-1.5", isCollapsed ? "flex-col" : "")}>
          <Button
            type="button"
            variant="outline"
            size={isCollapsed ? "icon" : "sm"}
            onClick={() => void handleLogout("/login?switch=1")}
            title="Switch account"
            aria-label="Switch account"
            className={cn(!isCollapsed && "flex-1")}
          >
            <Repeat2 className="h-3.5 w-3.5" />
            {!isCollapsed ? <span>Switch</span> : null}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => void handleLogout("/")}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[var(--bg)]">
      {/* Keyboard accessibility skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-lime focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#071112]"
      >
        Skip to main content
      </a>
      <CommandPalette />

      {/* Collapsible desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-[var(--border)] bg-[var(--surface-solid)] transition-[width] duration-150 ease-out lg:sticky lg:top-0 lg:block lg:h-dvh",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        {buildNavContent(collapsed, false)}
      </aside>

      {/* Mobile slide-out drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[var(--border)] bg-[var(--surface-solid)]">
            {buildNavContent(false, true)}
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
            {alertPermission === "default" ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void requestBrowserAlerts()}
                aria-label="Enable live pop-up alerts"
                title="Enable live pop-up alerts"
              >
                <BellRing className="h-4 w-4 text-lime" />
              </Button>
            ) : null}
            <ThemeToggle />
            <Button asChild variant="ghost" size="icon" aria-label="Notifications" className="relative">
              <Link href="/notifications">
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-lime" />
                ) : null}
              </Link>
            </Button>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-[max(6rem,env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>

        {/* Mobile bottom navigation bar (with iPhone home-indicator safe-area padding) */}
        <nav
          aria-label="Mobile quick navigation"
          className="glass-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border)] px-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
        >
          {MOBILE_BOTTOM_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const badge = item.href === "/messages" ? unreadMessages : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors",
                  active ? "text-lime" : "text-[var(--muted)] hover:text-[var(--fg)]",
                )}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  {badge > 0 ? (
                    <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-lime" />
                  ) : null}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
