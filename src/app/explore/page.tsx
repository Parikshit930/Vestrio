import type { Metadata } from "next";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ExploreView } from "@/components/explore/explore-view";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore",
  description: "Unified discovery for startups, founders, builders, and open startup roles.",
};

export default async function ExplorePage() {
  const session = await getOptionalSession();

  if (session) {
    return (
      <ProtectedLayout>
        <ExploreView />
      </ProtectedLayout>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={false} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <ExploreView />
      </main>
      <Footer />
    </div>
  );
}
