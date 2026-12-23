/**
 * Configurable brand and legal-entity metadata.
 * Kept env-driven so trademark/domain clearance can rename Vestrio cleanly.
 * Never invent fake officer names, addresses, or registration numbers.
 */
export const brandConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Vestrio",
  shortName: (process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Vestrio").slice(0, 12),
  tagline: process.env.NEXT_PUBLIC_APP_TAGLINE?.trim() || "Build Beyond Ideas.",
  description:
    "A startup-building network connecting founders, developers, designers, and operators to form real teams and execute together.",
  appUrl: process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
  supportEmail: process.env.NEXT_PUBLIC_BRAND_SUPPORT_EMAIL?.trim() || "",
  grievanceEmail: process.env.NEXT_PUBLIC_BRAND_GRIEVANCE_EMAIL?.trim() || "",
  securityEmail: process.env.NEXT_PUBLIC_BRAND_SECURITY_EMAIL?.trim() || "",
  grievanceOfficerName: process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME?.trim() || "",
  legalEntityName: process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim() || "",
  legalEntityAddress: process.env.NEXT_PUBLIC_LEGAL_ENTITY_ADDRESS?.trim() || "",
  launchMarket: "India",
  defaultTimezone: "Asia/Kolkata",
  pwaEnabled: process.env.NEXT_PUBLIC_PWA_ENABLED !== "false",
} as const;

export function getAllowedOrigins(): string[] {
  const raw = process.env.ALLOWED_APP_ORIGINS || brandConfig.appUrl;
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter((origin) => {
      try {
        const parsed = new URL(origin);
        return parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      } catch {
        return false;
      }
    });
}
