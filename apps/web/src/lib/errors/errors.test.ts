import { afterEach, describe, expect, it, vi } from "vitest";

import { appError, asAppError } from "@/lib/errors/as-app-error";
import {
  errorCause,
  NETWORK_TITLE,
  TIMEOUT_TITLE,
} from "@/lib/errors/error-cause";
import {
  onPermissionDenied,
  onSessionLost,
  signalFailure,
} from "@/lib/errors/failure-signals";
import {
  clearReportedErrors,
  REPORT_LIMIT,
  reportedErrors,
  reportError,
  subscribeReportedErrors,
} from "@/lib/errors/report-error";

const context = { url: "/v1/me", method: "get" };

afterEach(() => clearReportedErrors());

describe("AppError builders", () => {
  it("fills every field with its default", () => {
    expect(appError("not_found")).toEqual({
      kind: "not_found",
      status: null,
      type: null,
      title: "Not found",
      detail: null,
      traceId: null,
      fields: {},
      codes: {},
      retryAfter: null,
      safeToRetry: false,
      requiredRoles: [],
      cause: null,
    });
  });

  it("turns anything thrown into a defect", () => {
    expect(asAppError(new Error("boom"))).toMatchObject({
      kind: "defect",
      title: "boom",
    });
    expect(asAppError("text").kind).toBe("defect");
  });

  it("names the cause of an unavailable error only", () => {
    expect(
      errorCause(
        appError("unavailable", { title: TIMEOUT_TITLE, cause: "timeout" }),
      ),
    ).toBe("timeout");
    expect(
      errorCause(
        appError("unavailable", { title: NETWORK_TITLE, cause: "network" }),
      ),
    ).toBe("network");
    expect(
      errorCause(appError("unavailable", { status: 500, cause: "server" })),
    ).toBe("server");
    expect(errorCause(appError("conflict"))).toBeNull();
  });
});

describe("reportError (06 §14)", () => {
  it("reports an error once by its trace ID", () => {
    const error = appError("defect", { traceId: "t1" });
    expect(reportError(error, 1)).toBe(true);
    expect(reportError({ ...error, title: "Other" }, 2)).toBe(false);
    expect(reportedErrors()).toEqual([
      {
        key: "t1",
        kind: "defect",
        status: null,
        title: "Unexpected error",
        traceId: "t1",
        at: 1,
      },
    ]);
  });

  it("reports an error without a trace ID once by its message", () => {
    reportError(new Error("boom"));
    reportError(new Error("boom"));
    reportError(new Error("other"));
    expect(reportedErrors().map((entry) => entry.key)).toEqual([
      "other",
      "boom",
    ]);
  });

  it("keeps a bounded list, newest first, and tells its listeners", () => {
    const listener = vi.fn();
    const stop = subscribeReportedErrors(listener);
    for (let index = 0; index < REPORT_LIMIT + 5; index += 1) {
      reportError(appError("defect", { traceId: `t${index}` }));
    }
    stop();
    expect(reportedErrors()).toHaveLength(REPORT_LIMIT);
    expect(reportedErrors()[0]?.traceId).toBe(`t${REPORT_LIMIT + 4}`);
    expect(listener).toHaveBeenCalledTimes(REPORT_LIMIT + 5);
  });
});

describe("failure signals (06 §5, §6.2)", () => {
  it("tells the session's listeners about a 401", () => {
    const lost = vi.fn();
    const stop = onSessionLost(lost);
    const error = appError("session", { status: 401 });
    signalFailure(error, context);
    stop();
    signalFailure(error, context);
    expect(lost).toHaveBeenCalledOnce();
    expect(lost).toHaveBeenCalledWith(error, context);
  });

  it("asks for a /v1/me refresh on a 403 and reports a defect", () => {
    const denied = vi.fn();
    const stop = onPermissionDenied(denied);
    signalFailure(appError("permission", { status: 403 }), context);
    signalFailure(appError("defect", { status: 428, traceId: "t9" }), context);
    stop();
    expect(denied).toHaveBeenCalledOnce();
    expect(reportedErrors()[0]?.traceId).toBe("t9");
  });
});
// Tests the AppError builders and causes, the once-only error report, and the session and permission signals.
