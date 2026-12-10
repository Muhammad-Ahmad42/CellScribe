import {
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
  isAxiosError,
} from "axios";

import {
  type AppError,
  type AppErrorKind,
  isAppError,
} from "@/lib/errors/app-error";
import { appError, asAppError } from "@/lib/errors/as-app-error";
import { NETWORK_TITLE, TIMEOUT_TITLE } from "@/lib/errors/error-cause";
import { headerOf } from "@/lib/http/headers";
import { codesOf, fieldsOf, readProblem } from "@/lib/http/problem";
import { retryAfterSeconds } from "@/lib/http/retry-after";

const KIND_BY_STATUS: Readonly<Record<number, AppErrorKind>> = {
  400: "validation",
  401: "session",
  403: "permission",
  404: "not_found",
  409: "conflict",
  410: "not_found",
  412: "conflict",
  422: "validation",
  428: "defect",
  429: "rate_limited",
};

const TIMEOUT_CODES = ["ECONNABORTED", "ETIMEDOUT"];
const WITH_FIELDS = new Set([400, 409, 422]);
const SAFE_METHODS = ["get", "head", "options"];

function kindOf(status: number): AppErrorKind {
  if (status >= 500) return "unavailable";
  return KIND_BY_STATUS[status] ?? "defect";
}

function repeatable(config: InternalAxiosRequestConfig | undefined) {
  if (!config) return false;
  if (SAFE_METHODS.includes((config.method ?? "get").toLowerCase()))
    return true;
  return AxiosHeaders.from(config.headers).has("Idempotency-Key");
}

function fromResponse(response: AxiosResponse, safe: boolean): AppError {
  const { status } = response;
  const problem = readProblem(response.data);
  const kind = kindOf(status);
  return appError(kind, {
    status,
    type: problem?.type ?? null,
    ...(problem?.title ? { title: problem.title } : {}),
    detail: problem?.detail ?? null,
    traceId: problem?.trace_id ?? null,
    fields: WITH_FIELDS.has(status) ? fieldsOf(problem) : {},
    codes: WITH_FIELDS.has(status) ? codesOf(problem) : {},
    retryAfter:
      kind === "rate_limited"
        ? retryAfterSeconds(headerOf(response.headers, "retry-after"))
        : null,
    safeToRetry: kind === "unavailable" ? safe : true,
    requiredRoles: kind === "permission" ? (problem?.required_roles ?? []) : [],
    cause: kind === "unavailable" ? "server" : null,
  });
}

export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (!isAxiosError(error)) return asAppError(error);
  const safe = repeatable(error.config);
  if (error.response) return fromResponse(error.response, safe);
  const timedOut = TIMEOUT_CODES.includes(error.code ?? "");
  return appError("unavailable", {
    title: timedOut ? TIMEOUT_TITLE : NETWORK_TITLE,
    safeToRetry: safe,
    cause: timedOut ? "timeout" : "network",
  });
}
// Turns any failed call into one AppError by 06 §6.2's table, reading the problem+json body, Retry-After and the request's method.
