import {
  type AppError,
  type AppErrorKind,
  isAppError,
} from "@/lib/errors/app-error";

const DEFAULT_TITLES: Record<AppErrorKind, string> = {
  session: "Session ended",
  permission: "Not allowed",
  not_found: "Not found",
  conflict: "Changed elsewhere",
  validation: "Invalid input",
  rate_limited: "Too many requests",
  unavailable: "Service unavailable",
  defect: "Unexpected error",
};

export function appError(
  kind: AppErrorKind,
  overrides: Partial<Omit<AppError, "kind">> = {},
): AppError {
  return {
    kind,
    status: null,
    type: null,
    title: DEFAULT_TITLES[kind],
    detail: null,
    traceId: null,
    fields: {},
    codes: {},
    retryAfter: null,
    safeToRetry: false,
    requiredRoles: [],
    cause: null,
    ...overrides,
  };
}

export function defaultTitle(kind: AppErrorKind): string {
  return DEFAULT_TITLES[kind];
}

export function asAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof Error && error.message) {
    return appError("defect", { title: error.message });
  }
  return appError("defect");
}
// Builds AppError values with their defaults, and turns anything thrown into one, a defect when it is not already an AppError.
