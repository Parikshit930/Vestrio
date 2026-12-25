# Future Native Mobile Applications — Android (Kotlin) & iOS (Swift)

Vestrio's web app is built **mobile-backend-first**: no separate mobile backend should ever be created.

## 1. Shared Backend Contract

- **REST API base:** `/api/v1/*` (30 implemented endpoints)
- **OpenAPI 3.1 Spec:** [openapi.yaml](openapi.yaml) (source for generating Kotlin/Retrofit & Swift/URLSession typed clients)
- **Response envelope:** Unified `{ ok, data }` / `{ ok: false, error: { code, message } }` shape
- **Pagination & filtering:** Query-param filtering with bounded page sizes
- **Database & RLS:** Same PostgreSQL database (`ap-south-1`), same UUID identifiers, same Row Level Security policies

## 2. Authentication Strategy for Native Clients

- **Today (Supabase Auth):**
  - Android (Kotlin): `supabase-kt` with Google Credential Manager (ID token sign-in or PKCE deep link) + EncryptedSharedPreferences / Android Keystore.
  - iOS (Swift): `supabase-swift` with Sign in with Google / `ASWebAuthenticationSession` PKCE + iOS Keychain.
  - Native clients send `Authorization: Bearer <access_token>` to `/api/v1/*`.
- **If migrated to Firebase Auth later:** See [FIREBASE_AUTH_SETUP.md](FIREBASE_AUTH_SETUP.md).

## 3. Realtime & Push

- **Messaging / Live Updates:** Supabase Realtime channels (or future dedicated WebSocket gateway + Redis Pub/Sub) enforce identical conversation/workspace membership checks.
- **Push Notifications:** Add a `device_push_tokens` table (FCM for Android, APNs for iOS) linked to `notification_preferences` and background delivery workers when native apps begin development.

## 4. Shared Design Tokens

Keep brand identity consistent across Web, Kotlin Compose, and SwiftUI:
- Primary Carbon / Dark Canvas: `#071112`
- Surface Elevated: `#0C1A1C`
- Primary Accent (Glacier Teal): `#2DD4BF`
- Secondary Highlight (Soft Mint): `#6EE7B7`
- Light Canvas: `#F1F6F6`
- Typography: `Space Grotesk` (display/headings) + `Inter` (body/UI)
