import Link from "next/link";
import { VestrioLogo } from "@/components/brand/vestrio-logo";
import { brandConfig } from "@/lib/config/brand";

const FOOTER_GROUPS = [
  {
    title: "Platform",
    links: [
      { href: "/startups", label: "Explore Startups" },
      { href: "/builders", label: "Explore Builders" },
      { href: "/how-it-works", label: "How It Works" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/help", label: "Help Centre" },
    ],
  },
  {
    title: "Trust & Legal",
    links: [
      { href: "/guidelines", label: "Community Guidelines" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
      { href: "/login", label: "Sign In" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]/50">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <VestrioLogo size="md" />
            <p className="text-sm font-medium text-lime">{brandConfig.tagline}</p>
            <p className="max-w-xs text-sm leading-relaxed text-[var(--muted)]">
              Startup team formation and collaboration built for founders, engineers, designers, and
              operators starting in India.
            </p>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="font-display text-sm font-semibold text-[var(--fg)]">
                {group.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {brandConfig.name}. Built for real teams — no fake profiles
            or listings.
          </p>
          <p>
            Pre-launch beta · Legal policies are marked draft pending formal counsel review.
          </p>
        </div>
      </div>
    </footer>
  );
}
