import { apiError, apiOk, enforceRateLimit } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError } from "@/lib/errors";
import { validateUploadFile, type UploadBucket } from "@/lib/security/uploads";

export const dynamic = "force-dynamic";

const ALLOWED_BUCKETS: UploadBucket[] = [
  "avatars",
  "startup-logos",
  "portfolios",
  "message-attachments",
  "workspace-docs",
];

/**
 * Uploads validated file to private Supabase Storage under `<userId>/...`.
 * Enforces extension allowlist, MIME check, magic-byte inspection, & size limit.
 */
export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "upload_file", 15, 60);
    const { supabase, session } = await requireSession();

    const formData = await request.formData();
    const bucket = String(formData.get("bucket") || "") as UploadBucket;
    const file = formData.get("file");

    if (!ALLOWED_BUCKETS.includes(bucket)) {
      throw new BadRequestError("Invalid upload destination bucket.");
    }
    if (!(file instanceof File)) {
      throw new BadRequestError("A valid file must be provided.");
    }

    const headerSlice = await file.slice(0, 512).arrayBuffer();
    const validation = validateUploadFile({
      bucket,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      headerBytes: new Uint8Array(headerSlice),
    });

    if (!validation.valid || !validation.sanitizedName) {
      throw new BadRequestError(validation.error || "File validation failed.");
    }

    const storagePath = `${session.userId}/${crypto.randomUUID()}-${validation.sanitizedName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error } = await supabase.storage.from(bucket).upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
      cacheControl: "3600",
    });

    if (error) {
      throw new BadRequestError("Unable to store uploaded file.");
    }

    // Return a short-lived signed URL (never expose permanent public URLs for private buckets)
    const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(storagePath, 300);

    return apiOk(
      {
        bucket,
        storagePath,
        fileName: validation.sanitizedName,
        mimeType: file.type,
        sizeBytes: file.size,
        signedPreviewUrl: signed?.signedUrl ?? null,
      },
      201,
    );
  } catch (err) {
    return apiError(err);
  }
}
