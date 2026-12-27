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
    background_color: "#071112",
    theme_color: "#071112",
    orientation: "portrait-primary",
    categories: ["business", "productivity", "social"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/vestrio-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
