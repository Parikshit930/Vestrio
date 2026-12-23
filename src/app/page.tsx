import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LandingContent } from "@/components/marketing/landing-content";
import { VestrioLogoSplash } from "@/components/brand/vestrio-logo-splash";
import { getOptionalSession } from "@/lib/auth/session";
import { loadFeaturedStartups } from "@/lib/data/featured-startups";

export const dynamic = "force-dynamic";

/**
 * Root entry:
 * - Unauthenticated visitors see the cinematic animated Vestrio logo landing page,
 *   which smoothly transitions into the separate /login page when it finishes.
 * - Authenticated users go straight to the full Vestrio home page with zero splash delay.
 */
export default async function RootPage() {
  const session = await getOptionalSession();

  if (!session) {
    return <VestrioLogoSplash />;
  }

  const featuredStartups = await loadFeaturedStartups();

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated />
      <LandingContent isAuthenticated featuredStartups={featuredStartups} />
      <Footer />
    </div>
  );
}
