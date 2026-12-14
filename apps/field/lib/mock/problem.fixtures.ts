import { OFFLINE_TYPE, type AppError } from "@/lib/http/problem";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

function problem(type: string, title: string, status: number, extra: Partial<AppError> = {}): AppError {
  return { type: `/problems/${type}`, title, status, trace_id: TRACE, ...extra };
}

export const problemFixtures = {
  offline: { type: OFFLINE_TYPE, title: "No connection", status: 0 },
  timeout: problem("timeout", "The server didn't answer in time", 504),
  serverError: problem("server-error", "The server had a problem", 503),
  forbidden: problem("forbidden", "Access changed", 403),
  notFound: problem("not-found", "Not found", 404),
  rateLimited: problem("rate-limited", "Too many tries", 429, { retry_after: 60 }),
  deviceRevoked: problem("device-revoked", "This phone was removed", 401),
  deviceExpired: problem("device-expired", "This phone's sign-in expired", 401),
  appTooOld: problem("app-too-old", "Update the app", 426, { min_app_version: "1.3.0" }),
  deviceCodeInvalid: problem("device-code-invalid", "That code didn't work", 422),
  deviceCodeOtherPerson: problem("device-code-other-person", "The code is for someone else", 422),
  enrolNotAllowed: problem("enrol-not-allowed", "Only field engineers can enrol", 403),
  signInExpired: problem("sign-in-expired", "Your sign-in timed out", 401),
  signInTooOld: problem("sign-in-too-old", "Sign in again to enrol", 401),
  batchRefused: problem("batch-refused", "The server refused this batch", 422),
} satisfies Record<string, AppError>;
// Problem fixtures shared by every mock service, named as K1 and K2 name them.
