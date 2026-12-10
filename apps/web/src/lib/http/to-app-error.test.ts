import { afterEach, describe, expect, it } from "vitest";

import type { AppError } from "@/lib/errors/app-error";
import { errorCause } from "@/lib/errors/error-cause";
import { clearReportedErrors, reportedErrors } from "@/lib/errors/report-error";
import { http, REQUEST_MARK } from "@/lib/http/client";
import {
  type FakeAdapter,
  type FakeOutcome,
  installFakeAdapter,
} from "@/lib/http/fake-adapter";
import { toAppError } from "@/lib/http/to-app-error";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";
let fake: FakeAdapter | null = null;

function problem(status: number, extra: Record<string, unknown> = {}) {
  return {
    status,
    headers: { "content-type": "application/problem+json" },
    data: {
      type: "/problems/x",
      title: "Problem title",
      status,
      trace_id: TRACE,
      ...extra,
    },
  };
}

async function failure(
  outcome: FakeOutcome,
  request: { method?: string; headers?: Record<string, string> } = {},
): Promise<AppError> {
  fake = installFakeAdapter(() => outcome);
  const caught: unknown = await http
    .request({ url: "/v1/me", ...request })
    .then(
      () => null,
      (error: unknown) => error,
    );
  return caught as AppError;
}

afterEach(() => {
  fake?.restore();
  fake = null;
  clearReportedErrors();
});

describe("the Axios instance and its interceptor (06 §6.2)", () => {
  it("calls the same-origin /api with cookies, a time-out, Accept and the request mark only", async () => {
    fake = installFakeAdapter(() => ({ status: 200, data: { count: 3 } }));
    const answer = await http.get("/v1/workspaces/w1/approvals/count");
    const sent = fake.requests[0];
    expect(answer.data).toEqual({ count: 3 });
    expect(sent?.baseURL).toBe("/api");
    expect(sent?.withCredentials).toBe(true);
    expect(sent?.timeout).toBeGreaterThan(0);
    expect(Object.keys(sent?.headers.toJSON() ?? {})).toEqual([
      "Accept",
      "X-CellScribe-Request",
    ]);
  });

  it("marks every call, writes included, so none is a CORS-simple request (P145)", async () => {
    fake = installFakeAdapter(() => ({ status: 201, data: {} }));
    await http.post("/v1/workspaces/w1/approvals/a1/decision", {
      decision: "approve",
    });
    await http.delete("/v1/workspaces/w1/drafts/d1");
    expect(fake.requests.map((sent) => sent.headers.get(REQUEST_MARK))).toEqual(
      ["1", "1"],
    );
  });

  it("401 is a session error", async () => {
    const error = await failure(problem(401));
    expect(error).toMatchObject({
      kind: "session",
      status: 401,
      traceId: TRACE,
    });
  });

  it("403 is a permission error carrying required_roles", async () => {
    const error = await failure(
      problem(403, { required_roles: ["Reviewer", "Manager"] }),
    );
    expect(error).toMatchObject({
      kind: "permission",
      requiredRoles: ["Reviewer", "Manager"],
    });
  });

  it("404 is not_found", async () => {
    expect((await failure(problem(404))).kind).toBe("not_found");
  });

  it("409 is a conflict, keeping the problem's title and detail", async () => {
    const error = await failure(problem(409, { detail: "Already decided." }));
    expect(error).toMatchObject({
      kind: "conflict",
      title: "Problem title",
      detail: "Already decided.",
    });
  });

  it("412 is a conflict", async () => {
    expect((await failure(problem(412))).kind).toBe("conflict");
  });

  it("428 is a defect and is reported", async () => {
    const error = await failure(problem(428));
    expect(error.kind).toBe("defect");
    expect(reportedErrors()[0]).toMatchObject({
      kind: "defect",
      traceId: TRACE,
    });
  });

  it("429 is rate_limited with Retry-After in seconds", async () => {
    const reply = problem(429);
    const error = await failure({
      ...reply,
      headers: { ...reply.headers, "Retry-After": "30" },
    });
    expect(error).toMatchObject({
      kind: "rate_limited",
      retryAfter: 30,
      safeToRetry: true,
    });
  });

  it("400 is validation with errors[] as fields", async () => {
    const error = await failure(
      problem(400, { errors: [{ pointer: "/name", detail: "Enter a name." }] }),
    );
    expect(error).toMatchObject({
      kind: "validation",
      fields: { name: ["Enter a name."] },
    });
  });

  it("422 is validation with pointers turned into dotted paths", async () => {
    const errors = [
      { pointer: "/kpis/0", detail: "unknown code" },
      { pointer: "/kpis/0", detail: "duplicate" },
    ];
    const error = await failure(problem(422, { errors }));
    expect(error.fields).toEqual({ "kpis.0": ["unknown code", "duplicate"] });
  });

  it("a time-out is unavailable, named as a time-out, safe to retry for a read", async () => {
    const error = await failure("timeout");
    expect(error).toMatchObject({
      kind: "unavailable",
      status: null,
      safeToRetry: true,
    });
    expect(errorCause(error)).toBe("timeout");
  });

  it("a dropped connection is unavailable, named as the network", async () => {
    const error = await failure("network");
    expect(error.kind).toBe("unavailable");
    expect(errorCause(error)).toBe("network");
  });

  it("a 5xx is unavailable; a write without an Idempotency-Key is not safe to retry", async () => {
    const error = await failure(problem(503), { method: "post" });
    expect(error).toMatchObject({
      kind: "unavailable",
      status: 503,
      safeToRetry: false,
    });
    expect(errorCause(error)).toBe("server");
  });

  it("a 5xx on a write with an Idempotency-Key is safe to retry", async () => {
    const error = await failure(problem(500), {
      method: "post",
      headers: { "Idempotency-Key": "k1" },
    });
    expect(error.safeToRetry).toBe(true);
  });

  it("a body that is not problem+json still gives a typed error", async () => {
    const error = await failure({
      status: 502,
      data: "<html>Bad gateway</html>",
    });
    expect(error).toMatchObject({
      kind: "unavailable",
      traceId: null,
      title: "Service unavailable",
    });
  });

  it("passes an AppError through and turns anything else into a defect", () => {
    const known = toAppError(new Error("boom"));
    expect(known).toMatchObject({ kind: "defect", title: "boom" });
    expect(toAppError(known)).toBe(known);
  });
});
// Tests the Axios instance's settings and one interceptor case per row of 06 §6.2's table, through a fake adapter.
