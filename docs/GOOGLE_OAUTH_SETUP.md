# Google OAuth Setup Guide

Vestrio uses a single **Continue with Google** button via Supabase Auth PKCE flow.

## Minimal Scopes Only
Vestrio requests **only**:
- `openid`
- `email`
- `profile`

Do **NOT** request Gmail, Drive, Calendar, or Contacts scopes.

## Step 1: Google Cloud Console
1. Create or select a Google Cloud project.
2. Configure **OAuth consent screen** (External during beta; add test users if in Testing mode).
3. Add only the `openid`, `email`, and `profile` scopes.
4. Go to **APIs & Services > Credentials > Create Credentials > OAuth client ID**.
5. Application type: **Web application**.
6. Add Authorized JavaScript origins:
   - `http://localhost:3000` (local dev)
   - `https://YOUR_PRODUCTION_DOMAIN` (production)
7. Add Authorized redirect URIs:
   - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
8. Copy the **Client ID** and **Client Secret**.

## Step 2: Supabase Dashboard
1. Open **Authentication > Providers > Google**.
2. Enable Google and paste the Client ID and Client Secret (**never** place the Google Client Secret in Next.js browser env vars).
3. Open **Authentication > URL Configuration**:
   - **Site URL:** `http://localhost:3000` (or production HTTPS domain)
   - **Redirect URLs (exact allowlist):**
     - `http://localhost:3000/auth/callback`
     - `https://YOUR_PRODUCTION_DOMAIN/auth/callback`

## Step 3: Verify
1. Start the app and visit `/login`.
2. Click **Continue with Google**.
3. First-time accounts are routed automatically to `/onboarding`; returning accounts go straight to `/dashboard`.
