/**
 * Per-request Content Security Policy builder using cryptographic nonces.
 * Avoids 'unsafe-eval' in production and scopes external connections strictly.
 */
export function buildCspHeader(nonce: string, isDev: boolean): string {
  const supabaseOrigin = (() => {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    if (!raw || raw.includes("YOUR_PROJECT_REF")) return "";
    try {
      return new URL(raw).origin;
    } catch {
      return "";
    }
  })();

  const supabaseWs = supabaseOrigin ? supabaseOrigin.replace(/^https:/, "wss:").replace(/^http:/, "ws:") : "";

  const connectSrc = [
    "'self'",
    supabaseOrigin,
    supabaseWs,
    "https://*.supabase.co",
    "wss://*.supabase.co",
  ]
    .filter(Boolean)
    .join(" ");

  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co https://lh3.googleusercontent.com",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com https://*.supabase.co",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];

  return directives.join("; ");
}

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}
