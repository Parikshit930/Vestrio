"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  Briefcase,
  Compass,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Plus,
  Rocket,
  Search,
  Settings,
  Sparkles,
  UserPlus,
  Video,
} from "lucide-react";

const COMMAND_ITEMS = [
  { href: "/dashboard", label: "Dashboard", hint: "Overview & live stats", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", hint: "Startups, people & open roles", icon: Compass },
  { href: "/startups/new", label: "Add Startup", hint: "Create & publish a new startup", icon: Plus },
  { href: "/messages", label: "Chat Hub", hint: "Lounge, private team & DM chat", icon: MessageSquare },
  { href: "/workspaces", label: "My Teams", hint: "Workspaces, Kanban & team chat", icon: Briefcase },
  { href: "/pitching", label: "Pitching", hint: "Startup decks & pitch sessions", icon: Megaphone },
  { href: "/meetings", label: "Meetings", hint: "Schedule calls & .ics invites", icon: Video },
  { href: "/startups", label: "All Startups", hint: "Public startup listings", icon: Rocket },
  { href: "/matches", label: "Matches", hint: "Explainable match recommendations", icon: Sparkles },
  { href: "/applications", label: "Applications", hint: "Sent & received applications", icon: FileText },
  { href: "/connections", label: "Connections", hint: "Co-founder & builder requests", icon: UserPlus },
  { href: "/saved", label: "Saved Items", hint: "Bookmarked startups & pitches", icon: Bookmark },
  { href: "/notifications", label: "Alerts", hint: "Live activity & notifications", icon: Bell },
  { href: "/settings", label: "Settings", hint: "Profile, privacy & security", icon: Settings },
  { href: "/help", label: "Help Centre", hint: "Guides, reporting & support", icon: HelpCircle },
] as const;

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery("");
        setActiveIndex(0);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = React.useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(term) || item.hint.toLowerCase().includes(term),
    );
  }, [query]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-lime" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && filtered[activeIndex]) {
                e.preventDefault();
                go(filtered[activeIndex].href);
              }
            }}
            placeholder="Jump to a page or action..."
            className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <kbd className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--muted)]">No matching destinations.</p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={item.href}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => go(item.href)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    active ? "bg-lime/15 text-[var(--fg)]" : "text-[var(--muted)] hover:bg-[var(--surface-2)]/60"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-lime" : ""}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--fg)]">{item.label}</p>
                    <p className="truncate text-[11px] text-[var(--muted)]">{item.hint}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
