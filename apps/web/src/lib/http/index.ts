export { http, REQUEST_MARK, REQUEST_TIMEOUT_MS } from "@/lib/http/client";
export { versionOf, writeHeaders } from "@/lib/http/headers";
export { pathSegment } from "@/lib/http/path-segment";
export { fieldsOf, type Problem, readProblem } from "@/lib/http/problem";
export {
  onPermissionDenied,
  onSessionLost,
  type SignalContext,
  type SignalListener,
} from "@/lib/errors/failure-signals";
export { toAppError } from "@/lib/http/to-app-error";
// The public entry of lib/http, imported only by *.http.ts service files (06d L2); the failure signals live in lib/errors.
