export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status = 400, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

type ErrorLike = {
  message?: string;
  code?: string;
  status?: number;
  details?: string;
  hint?: string;
};

export function toApiError(error: unknown, fallback = "Something went wrong. Please try again."): ApiError {
  if (error instanceof ApiError) return error;
  const err = (error ?? {}) as ErrorLike;
  const message = err.message || fallback;
  const code = err.code || "";
  let status = err.status || 400;

  if (code === "PGRST116" || code === "P0002" || /not found/i.test(message)) status = 404;
  else if (code === "42501" || /permission denied|row-level security|not authorized|forbidden/i.test(message)) status = 403;
  else if (code === "23505" || /duplicate key|already exists/i.test(message)) status = 409;
  else if (code === "23503" || /foreign key/i.test(message)) status = 422;
  else if (code === "22023" || code === "23514" || code === "22P02") status = 422;
  else if (/invalid login credentials|invalid email or password|email not confirmed/i.test(message)) status = 401;

  const friendly = friendlyMessage(code, message);
  return new ApiError(friendly, status);
}

function friendlyMessage(code: string, message: string): string {
  if (/invalid login credentials/i.test(message)) return "Invalid email or password.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email address before signing in.";
  if (/user already registered|already been registered/i.test(message)) return "An account with this email already exists.";
  if (/password should be at least/i.test(message)) return "Password must be at least 8 characters.";
  if (code === "23505") return "A record with those details already exists.";
  if (code === "42501") return "You do not have permission to perform this action.";
  return message || "Something went wrong. Please try again.";
}

export function validationError(errors: Record<string, string[]>, message = "Please correct the highlighted fields."): ApiError {
  return new ApiError(message, 422, errors);
}
