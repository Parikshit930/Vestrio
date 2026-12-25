# Firebase Authentication Blueprint (Optional Future Migration)

> **Status: BLUEPRINT ONLY — NOT ACTIVE**
> Vestrio's live production app uses **Supabase Auth** (`@supabase/ssr`, Google OAuth PKCE + Email/Password + OTP recovery). Do **not** run two authentication providers simultaneously.

This guide documents how to migrate authentication to **Firebase Authentication** if Vestrio later moves to the paid Google Cloud blueprint (`infrastructure/terraform/`).

## 1. Web Session Cookie Flow (When Migrating)

1. User clicks **Continue with Google** (minimal scopes: `openid`, `email`, `profile`).
2. Firebase client SDK returns a short-lived **Firebase ID token**.
3. Client sends the ID token over HTTPS (`POST /api/v1/auth/session`) with CSRF Origin validation.
4. Backend verifies token signature, issuer, audience, expiry, and revocation using **Firebase Admin SDK** (`verifyIdToken(idToken, true)`).
5. Backend mints an `HttpOnly`, `Secure`, `SameSite=Lax` Firebase session cookie via `createSessionCookie(...)`.
6. Client clears local Firebase SDK persistence where appropriate.
7. Protected routes validate the session cookie server-side; logout calls `revokeRefreshTokens(uid)` and clears the cookie.

## 2. Future Native App Flow (Android Kotlin / iOS Swift)

- Native clients authenticate via native Firebase Auth SDKs, store tokens in Android Keystore / iOS Keychain, and send `Authorization: Bearer <ID_TOKEN>` to the shared `/api/v1` API.

## 3. Migration Considerations & Residency

- **User ID mapping:** Preserve `supabase_user_id` ↔ `firebase_uid` mapping table during transition so existing ownership/RLS foreign keys stay intact.
- **Data residency caveat:** Firebase Authentication user records and token signing infrastructure are managed globally by Google Cloud/Firebase; confirm applicable DPDP Act 2023/Rules 2025 cross-border implications with legal counsel before switching.
- **Admin MFA:** Enforce TOTP/WebAuthn MFA for all privileged staff roles before granting admin claims.
