import { describe, expect, it } from "vitest";

import * as z from "@/lib/zod";

import { issuesToErrors, zodResolver } from "./zod-resolver";

const schema = z.object({ reason: z.string(), note: z.string() }).check(
  z.superRefine((values, context) => {
    if (!values.reason) {
      context.issues.push({
        code: "custom",
        message: "reason_missing",
        path: ["reason"],
        input: values.reason,
      });
    }
    if (values.note.length > 3) {
      context.issues.push({
        code: "custom",
        message: "note_long",
        path: ["note"],
        input: values.note,
      });
    }
  }),
);

const options = { fields: {}, shouldUseNativeValidation: false };

describe("lib/forms zodResolver", () => {
  it("passes the parsed values when the schema accepts them", async () => {
    const resolve = zodResolver(schema);
    const result = await resolve({ reason: "a", note: "ok" }, {}, options);
    expect(result).toEqual({ values: { reason: "a", note: "ok" }, errors: {} });
  });

  it("gives each failing field its first message", async () => {
    const resolve = zodResolver(schema);
    const result = await resolve({ reason: "", note: "long" }, {}, options);
    expect(result.values).toEqual({});
    expect(result.errors).toEqual({
      reason: { type: "custom", message: "reason_missing" },
      note: { type: "custom", message: "note_long" },
    });
  });

  it("nests paths and keeps the first issue on a field", () => {
    const errors = issuesToErrors([
      { path: ["a", "b"], message: "one", code: "custom" },
      { path: ["a", "b"], message: "two", code: "custom" },
      { path: [], message: "whole", code: "custom" },
    ]);
    expect(errors).toEqual({
      a: { b: { type: "custom", message: "one" } },
      root: { type: "custom", message: "whole" },
    });
  });
});
// Unit tests of the React Hook Form resolver over lib/zod: values through, the first issue per field, nested paths and the root.
