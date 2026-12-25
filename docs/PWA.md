# Progressive Web App (PWA) — Vestrio

## 1. Current Implementation

- **Web App Manifest:** [src/app/manifest.ts](../src/app/manifest.ts)
  - Name: `Vestrio — Build Beyond Ideas.`
  - Display: `standalone`
  - Theme & Background: `#071112` (Graphite Carbon)
  - Vector app mark: `/icons/vestrio-mark.svg`
- **Service Worker:** [public/sw.js](../public/sw.js)
  - Cache version: `vestrio-static-v1`
  - Pre-caches only `/offline.html` and `/icons/vestrio-mark.svg`.
  - Served with `Cache-Control: no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /` (`next.config.ts`).

## 2. Security Rules (Enforced in `public/sw.js`)

- **Never cached or intercepted:** `/api/`, `/auth/`, `/dashboard`, `/onboarding`, `/messages`, `/workspaces`, `/applications`, `/connections`, `/notifications`, `/settings`, `/admin`, `/startups/new`.
- **Cached (static immutable only):** `/_next/static/`, `/icons/`, and static extensions (`.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.woff2`, `.ico`).
- **Logout purge:** Clicking **Sign out** in `src/components/layout/app-shell.tsx` broadcasts `{ type: "CLEAR_CACHES" }` to the active service worker, wiping all caches immediately.
- **No secrets:** Zero auth tokens, cookies, or private payloads ever enter Cache Storage.

## 3. Future Enhancements

- Add rasterized `192×192`, `512×512`, and maskable PNG icons for maximum Android/iOS install prompt fidelity.
- Add Web Push notification subscription endpoint (`/api/v1/notifications/push-subscribe`) once VAPID keys are configured.
- Prompt users gracefully when a new service worker version activates (`SKIP_WAITING`).
