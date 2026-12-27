import { describe, expect, it } from "vitest";
import { sanitizeFileName, validateUploadFile } from "@/lib/security/uploads";

const PDF_MAGIC = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const PNG_MAGIC = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const EXE_MAGIC = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);

describe("Secure upload validation", () => {
  it("accepts a real PDF pitch deck under size limit", () => {
    const res = validateUploadFile({
      bucket: "portfolios",
      fileName: "vestrio-deck.pdf",
      mimeType: "application/pdf",
      sizeBytes: 250_000,
      headerBytes: PDF_MAGIC,
    });
    expect(res.valid).toBe(true);
    expect(res.sanitizedName).toBe("vestrio-deck.pdf");
  });

  it("rejects executable disguised with .pdf extension (magic-byte mismatch)", () => {
    const res = validateUploadFile({
      bucket: "portfolios",
      fileName: "invoice.pdf",
      mimeType: "application/pdf",
      sizeBytes: 12_000,
      headerBytes: EXE_MAGIC,
    });
    expect(res.valid).toBe(false);
  });

  it("blocks SVG and HTML uploads to prevent stored XSS", () => {
    expect(
      validateUploadFile({
        bucket: "avatars",
        fileName: "avatar.svg",
        mimeType: "image/svg+xml",
        sizeBytes: 1024,
        headerBytes: PNG_MAGIC,
      }).valid,
    ).toBe(false);

    expect(
      validateUploadFile({
        bucket: "workspace-docs",
        fileName: "payload.html",
        mimeType: "text/html",
        sizeBytes: 512,
        headerBytes: new Uint8Array([0x3c, 0x68, 0x74, 0x6d]),
      }).valid,
    ).toBe(false);
  });

  it("rejects oversized files", () => {
    const res = validateUploadFile({
      bucket: "avatars",
      fileName: "big.png",
      mimeType: "image/png",
      sizeBytes: 5 * 1024 * 1024,
      headerBytes: PNG_MAGIC,
    });
    expect(res.valid).toBe(false);
  });

  it("sanitizes path traversal and null bytes from filenames", () => {
    expect(sanitizeFileName("../../etc/passwd\0.png")).toBe("passwd.png");
    expect(sanitizeFileName("..hidden..deck.pdf")).toBe("hidden.deck.pdf");
  });
});
