import type { MetadataRoute } from "next";
import { brandConfig } from "@/lib/config/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = brandConfig.appUrl.replace(/\/+$/, "");
  const publicPaths = [
    "",
    "/home",
    "/about",
    "/how-it-works",
    "/startups",
    "/builders",
    "/pricing",
    "/contact",
    "/help",
    "/guidelines",
    "/privacy",
    "/terms",
  ];
  const lastModified = new Date();
  return publicPaths.map((path) => ({
    url: `${base}${path}`,
    lastModified,
    changeFrequency: path === "" || path === "/home" || path === "/startups" || path === "/builders" ? "daily" : "monthly",
    priority: path === "" || path === "/home" ? 1 : path === "/startups" || path === "/builders" ? 0.9 : 0.6,
  }));
}
