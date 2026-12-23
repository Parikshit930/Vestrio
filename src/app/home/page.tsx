import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LandingContent } from "@/components/marketing/landing-content";
import { brandConfig } from "@/lib/config/brand";
import { getOptionalSession } from "@/lib/auth/session";
import { loadFeaturedStartups } from "@/lib/data/featured-startups";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home",
  description: `Discover real startups, founders, and builders on ${brandConfig.name}. ${brandConfig.tagline}`,
};

export default async function PublicHomePage() {
  const session = await getOptionalSession();
  const featuredStartups = await loadFeaturedStartups();

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <LandingContent
        isAuthenticated={Boolean(session)}
        featuredStartups={featuredStartups}
      />
      <Footer />
    </div>
  );
}
