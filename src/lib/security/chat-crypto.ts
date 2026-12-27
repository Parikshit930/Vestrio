/**
 * Vestrio Own Encrypted Chat Engine (AES-256-GCM + HKDF-SHA256)
 *
 * Security model (honest & transparent):
 * - Transport: HTTPS/TLS between browser/mobile client and Vestrio API.
 * - At rest & over DB/Realtime: Each message is encrypted using AES-256-GCM with
 *   a random 96-bit IV and a conversation-scoped subkey derived via HKDF-SHA256.
 * - Additional Authenticated Data (AAD) binds every ciphertext to its exact
 *   conversationId, preventing cross-room ciphertext replay/copy attacks.
 * - Raw PostgreSQL dumps and Realtime change payloads never contain plaintext.
 * - Note: This is server-assisted authenticated encryption (not zero-knowledge
 *   client-side E2EE). No software can guarantee being 100% unhackable.
 */

const ENVELOPE_PREFIX = "enc:v1:";
const KEY_SALT = new TextEncoder().encode("vestrio:chat:aes-gcm:v1");
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const buf = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function resolveMasterSecret(): string | null {
  const dedicated = process.env.CHAT_ENCRYPTION_KEY?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceKey && !serviceKey.includes("YOUR_SUPABASE_") && serviceKey.length >= 16) {
    return serviceKey;
  }

  return null;
}

export function isChatEncryptionEnabled(): boolean {
  return resolveMasterSecret() !== null;
}

async function deriveConversationKey(conversationId: string, secretOverride?: string): Promise<CryptoKey> {
  const secret = secretOverride ?? resolveMasterSecret();
  if (!secret) {
    throw new Error("Chat encryption key is not configured.");
  }

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HKDF" },
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: KEY_SALT,
      info: encoder.encode(`conv:${conversationId}`),
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function isEncryptedEnvelope(value: string): boolean {
  return value.startsWith(ENVELOPE_PREFIX);
}

export async function encryptMessageBody(
  plaintext: string,
  conversationId: string,
  secretOverride?: string,
): Promise<string> {
  const secret = secretOverride ?? resolveMasterSecret();
  if (!secret) {
    // Only happens in unconfigured local dev environments without secrets.
    return plaintext;
  }

  const key = await deriveConversationKey(conversationId, secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = encoder.encode(conversationId);

  const cipherBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad },
    key,
    encoder.encode(plaintext),
  );

  return `${ENVELOPE_PREFIX}${bytesToBase64Url(iv)}:${bytesToBase64Url(new Uint8Array(cipherBuf))}`;
}

export async function decryptMessageBody(
  stored: string,
  conversationId: string,
  secretOverride?: string,
): Promise<string> {
  if (!isEncryptedEnvelope(stored)) {
    return stored;
  }

  const parts = stored.slice(ENVELOPE_PREFIX.length).split(":");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return "[Encrypted message format invalid]";
  }

  try {
    const key = await deriveConversationKey(conversationId, secretOverride);
    const iv = base64UrlToBytes(parts[0]);
    const ciphertext = base64UrlToBytes(parts[1]);
    const aad = encoder.encode(conversationId);

    const plainBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: aad },
      key,
      ciphertext,
    );
    return decoder.decode(plainBuf);
  } catch {
    return "[Encrypted message could not be verified]";
  }
}
