export {
  APP_ERROR_KINDS,
  type AppError,
  type AppErrorKind,
  isAppError,
} from "@/lib/errors/app-error";
export { appError, asAppError, defaultTitle } from "@/lib/errors/as-app-error";
export {
  onPermissionDenied,
  onSessionLost,
  type SignalContext,
  type SignalListener,
  signalFailure,
} from "@/lib/errors/failure-signals";
export {
  type ErrorCause,
  errorCause,
  NETWORK_TITLE,
  TIMEOUT_TITLE,
} from "@/lib/errors/error-cause";
export { MFA_REQUIRED, needsFreshCheck } from "@/lib/errors/fresh-check";
export {
  clearReportedErrors,
  failureOf,
  REPORT_LIMIT,
  type ReportedError,
  reportedErrors,
  reportError,
  subscribeReportedErrors,
} from "@/lib/errors/report-error";
// The public entry of lib/errors: the AppError shape, its builders, its cause, and the once-per-error report.
