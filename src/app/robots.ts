import type { MetadataRoute } from "next";
import { brandConfig } from "@/lib/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/how-it-works", "/startups", "/builders", "/pricing", "/contact", "/help", "/guidelines", "/privacy", "/terms"],
        disallow: [
          "/api/",
          "/auth/",
          "/dashboard",
          "/onboarding",
          "/messages",
          "/workspaces",
          "/applications",
          "/connections",
          "/notifications",
          "/settings",
          "/admin",
        ],
      },
    ],
    sitemap: `${brandConfig.appUrl.replace(/\/+$/, "")}/sitemap.xml`,
  };
}
