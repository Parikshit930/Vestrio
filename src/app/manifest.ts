import type { MetadataRoute } from "next";
import { brandConfig } from "@/lib/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brandConfig.name} — ${brandConfig.tagline}`,
    short_name: brandConfig.shortName,
    description: brandConfig.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0B1020",
    theme_color: "#0B1020",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/vestrio-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
