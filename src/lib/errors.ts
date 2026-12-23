/**
 * Central application error hierarchy.
 * Internal details are logged server-side ONLY and never serialized to clients.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly expose: boolean;

  constructor(options: {
    message: string;
    statusCode: number;
    code: string;
    details?: unknown;
    expose?: boolean;
    cause?: unknown;
  }) {
    super(options.message, options.cause ? { cause: options.cause } : undefined);
    this.name = "AppError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
    this.expose = options.expose ?? options.statusCode < 500;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Invalid request.", details?: unknown) {
    super({ message, statusCode: 400, code: "BAD_REQUEST", details });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required.") {
    super({ message, statusCode: 401, code: "UNAUTHORIZED" });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super({ message, statusCode: 403, code: "FORBIDDEN" });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Requested resource was not found.") {
    super({ message, statusCode: 404, code: "NOT_FOUND" });
  }
}

export class ConflictError extends AppError {
  constructor(message = "This action conflicts with existing data.") {
    super({ message, statusCode: 409, code: "CONFLICT" });
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;
  constructor(retryAfterSeconds = 60) {
    super({
      message: "Too many requests. Please slow down and try again shortly.",
      statusCode: 429,
      code: "RATE_LIMITED",
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = "Service is not configured yet.") {
    super({ message, statusCode: 503, code: "SERVICE_UNAVAILABLE", expose: true });
  }
}

export function mapDatabaseError(err: { code?: string; message?: string } | null | undefined): AppError {
  const pgCode = err?.code;
  if (pgCode === "23505") {
    const msg = err?.message?.toLowerCase() ?? "";
    if (msg.includes("username")) {
      return new ConflictError("That username is already taken — please pick a different username.");
    }
    if (msg.includes("idx_unique_general_application")) {
      return new ConflictError("You already have an active general application for this startup.");
    }
    return new ConflictError("A record with those unique details already exists.");
  }
  if (pgCode === "23503") {
    return new BadRequestError("Referenced record does not exist or cannot be modified.");
  }
  if (pgCode === "22P02") {
    return new BadRequestError("Invalid identifier or field format.");
  }
  if (pgCode === "42501") {
    return new ForbiddenError();
  }
  if (pgCode === "23514") {
    return new BadRequestError("One or more fields failed database validation rules.");
  }
  return new AppError({
    message: "An unexpected database error occurred.",
    statusCode: 500,
    code: "DATABASE_ERROR",
    expose: false,
    cause: err,
  });
}
