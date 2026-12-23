import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, BadRequestError, RateLimitError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, logStructured } from "@/lib/security/audit";

export interface ApiSuccessEnvelope<T> {
  ok: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function apiOk<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  const body: ApiSuccessEnvelope<T> = meta ? { ok: true, data, meta } : { ok: true, data };
  return NextResponse.json(body, { status });
}

export function apiError(err: unknown, fallbackStatus = 500) {
  if (err instanceof AppError) {
    const body: ApiErrorEnvelope = {
      ok: false,
      error: {
        code: err.code,
        message: err.expose ? err.message : "An internal error occurred.",
        ...(err.expose && err.details ? { details: err.details } : {}),
      },
    };
    const headers: Record<string, string> = {};
    if (err instanceof RateLimitError) {
      headers["Retry-After"] = String(err.retryAfterSeconds);
    }
    return NextResponse.json(body, { status: err.statusCode, headers });
  }

  if (err instanceof ZodError) {
    const body: ApiErrorEnvelope = {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Please check your input and try again.",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
    return NextResponse.json(body, { status: 400 });
  }

  logStructured("error", "unhandled_api_error", {
    errorName: err instanceof Error ? err.name : typeof err,
    errorMessage: err instanceof Error ? err.message : "unknown",
  });

  const body: ApiErrorEnvelope = {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Please try again later.",
    },
  };
  return NextResponse.json(body, { status: fallbackStatus });
}

/**
 * Safely reads and size-limits JSON request bodies to prevent DoS abuse.
 */
export async function readJsonBody<T = unknown>(request: Request, maxBytes = 64 * 1024): Promise<T> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new BadRequestError("Request payload is too large.");
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new BadRequestError("Request payload is too large.");
  }
  if (!text.trim()) {
    throw new BadRequestError("Request body cannot be empty.");
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new BadRequestError("Invalid JSON request body.");
  }
}

export async function enforceRateLimit(
  request: Request,
  bucket: string,
  limit = 60,
  windowSeconds = 60,
  userId?: string,
): Promise<void> {
  const scope = userId ? `u:${userId}` : `ip:${getClientIp(request.headers)}`;
  const result = await checkRateLimit({
    key: `${bucket}:${scope}`,
    limit,
    windowSeconds,
  });
  if (!result.allowed) {
    const retry = Math.max(1, result.resetAtUnixSeconds - Math.floor(Date.now() / 1000));
    throw new RateLimitError(retry);
  }
}

export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
