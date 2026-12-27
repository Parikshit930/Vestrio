import { describe, expect, it } from "vitest";
import {
  decryptMessageBody,
  encryptMessageBody,
  isEncryptedEnvelope,
} from "@/lib/security/chat-crypto";

const TEST_SECRET = "vestrio-test-master-secret-key-32bytes-min";
const CONV_A = "11111111-1111-4111-8111-111111111111";
const CONV_B = "22222222-2222-4222-8222-222222222222";

describe("Vestrio encrypted chat engine (AES-256-GCM)", () => {
  it("encrypts and decrypts ASCII, Hindi (Devanagari), and emoji cleanly", async () => {
    const text = "नमस्ते टीम! Let's ship Vestrio 🚀 v1 tonight.";
    const enc = await encryptMessageBody(text, CONV_A, TEST_SECRET);

    expect(isEncryptedEnvelope(enc)).toBe(true);
    expect(enc).not.toContain("Vestrio");
    expect(enc).not.toContain("नमस्ते");

    const dec = await decryptMessageBody(enc, CONV_A, TEST_SECRET);
    expect(dec).toBe(text);
  });

  it("uses a unique random IV per message so identical plaintexts produce different ciphertexts", async () => {
    const a = await encryptMessageBody("same message", CONV_A, TEST_SECRET);
    const b = await encryptMessageBody("same message", CONV_A, TEST_SECRET);
    expect(a).not.toBe(b);
  });

  it("rejects cross-conversation replay via AAD + HKDF per-room keys", async () => {
    const enc = await encryptMessageBody("top secret team plan", CONV_A, TEST_SECRET);
    const decWrongRoom = await decryptMessageBody(enc, CONV_B, TEST_SECRET);
    expect(decWrongRoom).toBe("[Encrypted message could not be verified]");
  });

  it("detects ciphertext tampering", async () => {
    const enc = await encryptMessageBody("do not alter", CONV_A, TEST_SECRET);
    // Flip a real ciphertext/tag byte (not trailing unused base64 padding bits)
    const idx = enc.length - 8;
    const replacement = enc[idx] === "A" ? "B" : "A";
    const tampered = enc.slice(0, idx) + replacement + enc.slice(idx + 1);
    const dec = await decryptMessageBody(tampered, CONV_A, TEST_SECRET);
    expect(dec).toBe("[Encrypted message could not be verified]");
  });

  it("passes legacy unencrypted messages through unchanged", async () => {
    const legacy = "hello legacy message";
    expect(await decryptMessageBody(legacy, CONV_A, TEST_SECRET)).toBe(legacy);
  });
});
