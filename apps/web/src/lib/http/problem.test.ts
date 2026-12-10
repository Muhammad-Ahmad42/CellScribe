import { describe, expect, it } from "vitest";

import { versionOf, writeHeaders } from "@/lib/http/headers";
import { fieldsOf, pathOf, readProblem } from "@/lib/http/problem";
import { retryAfterSeconds } from "@/lib/http/retry-after";

describe("problem+json bodies (06 §6.2)", () => {
  it("turns pointers into dotted paths", () => {
    expect(pathOf("/kpis/0")).toBe("kpis.0");
    expect(pathOf("/name")).toBe("name");
    expect(pathOf("/")).toBe("");
    expect(pathOf("")).toBe("");
    expect(pathOf("/a~1b/c~0d")).toBe("a/b.c~d");
  });

  it("keeps the trace ID when errors[] is malformed", () => {
    const problem = readProblem({
      title: "Bad",
      trace_id: "t1",
      errors: [{ field: "x" }],
    });
    expect(problem?.trace_id).toBe("t1");
    expect(fieldsOf(problem)).toEqual({});
  });

  it("gives no fields and no problem for a body that is not an object", () => {
    expect(readProblem("<html />")).toBeNull();
    expect(fieldsOf(null)).toEqual({});
  });
});

describe("Retry-After", () => {
  it("reads seconds", () => {
    expect(retryAfterSeconds("30")).toBe(30);
    expect(retryAfterSeconds(12)).toBe(12);
  });

  it("reads an HTTP date as seconds from now", () => {
    const now = Date.parse("2026-11-17T06:12:00Z");
    expect(retryAfterSeconds("Tue, 17 Nov 2026 06:12:45 GMT", now)).toBe(45);
  });

  it("gives null for a missing or unreadable value", () => {
    expect(retryAfterSeconds(undefined)).toBeNull();
    expect(retryAfterSeconds("soon")).toBeNull();
  });
});

describe("write headers", () => {
  it("sends the Idempotency-Key, and If-Match only with a version", () => {
    expect(writeHeaders({ idempotencyKey: "k1", ifMatch: '"v3"' })).toEqual({
      "Idempotency-Key": "k1",
      "If-Match": '"v3"',
    });
    expect(writeHeaders({ idempotencyKey: "k1", ifMatch: null })).toEqual({
      "Idempotency-Key": "k1",
    });
  });

  it("reads the ETag as the version", () => {
    expect(versionOf({ headers: { etag: '"v3"' } })).toBe('"v3"');
    expect(versionOf({ headers: {} })).toBeNull();
  });
});

describe("unsafe and malformed pointers (security review)", () => {
  it("never throws on prototype names and drops their unsafe segments", () => {
    const errors = [
      { pointer: "/__proto__", detail: "a" },
      { pointer: "/constructor", detail: "b" },
      { pointer: "/toString", detail: "c" },
      { pointer: "/__proto__/polluted", detail: "d" },
    ];
    const fields = fieldsOf(readProblem({ errors }));
    expect(fields).toEqual({
      "": ["a", "b"],
      toString: ["c"],
      polluted: ["d"],
    });
    expect(Object.getPrototypeOf(fields)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("drops a pointer that does not start with a slash", () => {
    expect(pathOf("name")).toBeNull();
    const errors = [
      { pointer: "name", detail: "x" },
      { pointer: "/name", detail: "y" },
    ];
    expect(fieldsOf(readProblem({ errors }))).toEqual({ name: ["y"] });
  });
});
// Tests the problem+json reader, the pointer paths, Retry-After and the write headers of lib/http.
