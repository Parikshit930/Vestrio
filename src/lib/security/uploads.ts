/**
 * Secure file upload validation:
 * - Extension allowlist
 * - MIME type allowlist
 * - Actual magic-byte signature verification (prevents disguised executables)
 * - Filename sanitization (prevents path traversal and null bytes)
 * - Size limits per bucket
 */

export type UploadBucket =
  | "avatars"
  | "startup-logos"
  | "portfolios"
  | "message-attachments"
  | "workspace-docs";

interface BucketRule {
  maxBytes: number;
  allowedMimes: readonly string[];
  allowedExtensions: readonly string[];
}

export const UPLOAD_RULES: Record<UploadBucket, BucketRule> = {
  avatars: {
    maxBytes: 2 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
  },
  "startup-logos": {
    maxBytes: 2 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
  },
  portfolios: {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
    allowedExtensions: [".pdf", ".jpg", ".jpeg", ".png", ".webp"],
  },
  "message-attachments": {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"],
    allowedExtensions: [".pdf", ".jpg", ".jpeg", ".png", ".webp", ".txt"],
  },
  "workspace-docs": {
    maxBytes: 15 * 1024 * 1024,
    allowedMimes: [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "text/plain",
      "text/csv",
    ],
    allowedExtensions: [".pdf", ".jpg", ".jpeg", ".png", ".webp", ".txt", ".csv"],
  },
};

const DANGEROUS_EXTENSIONS = new Set([
  ".exe", ".dll", ".bat", ".cmd", ".sh", ".ps1", ".js", ".mjs", ".cjs",
  ".php", ".py", ".rb", ".pl", ".jar", ".html", ".htm", ".svg", ".xml", ".xhtml",
]);

export function sanitizeFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() || "file";
  const cleaned = base
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".")
    .replace(/^[._]+/, "")
    .slice(0, 120);
  return cleaned || "upload";
}

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx < 0) return "";
  return fileName.slice(idx).toLowerCase();
}

export function matchesMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 4) {
    return mimeType === "text/plain" || mimeType === "text/csv";
  }
  switch (mimeType) {
    case "image/png":
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case "image/jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/webp":
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
      );
    case "application/pdf":
      return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
    case "text/plain":
    case "text/csv": {
      // Reject binary null bytes in text uploads
      const sample = bytes.slice(0, Math.min(bytes.length, 512));
      for (const b of sample) {
        if (b === 0x00) return false;
      }
      return true;
    }
    default:
      return false;
  }
}

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
  sanitizedName?: string;
}

export function validateUploadFile(options: {
  bucket: UploadBucket;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  headerBytes: Uint8Array;
}): UploadValidationResult {
  const { bucket, fileName, mimeType, sizeBytes, headerBytes } = options;
  const rule = UPLOAD_RULES[bucket];
  const sanitizedName = sanitizeFileName(fileName);
  const ext = getExtension(sanitizedName);

  if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !rule.allowedExtensions.includes(ext)) {
    return { valid: false, error: `File extension "${ext || "none"}" is not permitted.` };
  }
  if (!rule.allowedMimes.includes(mimeType)) {
    return { valid: false, error: `File type "${mimeType}" is not permitted for this upload.` };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > rule.maxBytes) {
    return {
      valid: false,
      error: `File size must be between 1 byte and ${Math.round(rule.maxBytes / (1024 * 1024))} MB.`,
    };
  }
  if (!matchesMagicBytes(headerBytes, mimeType)) {
    return {
      valid: false,
      error: "File contents do not match the declared file type.",
    };
  }

  return { valid: true, sanitizedName };
}
