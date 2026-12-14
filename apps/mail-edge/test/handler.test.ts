import { describe, expect, it } from "vitest";
import { handleEmail } from "../src/index.ts";
import { MAX_MESSAGE_BYTES } from "../src/types.ts";
import type { Call } from "./helpers.ts";
import { env, fakeDeps, fakeMessage } from "./helpers.ts";

const raw =
  "Authentication-Results: mx.routing.example; dmarc=pass header.from=x.example\r\nSubject: hi\r\n\r\nbody\r\n";

describe("the email handler", () => {
  it("refuses a recipient outside the hosted domain", async () => {
    const calls: Call[] = [];
    const message = fakeMessage(raw, "a@b.example", "x@other.example");
    await handleEmail(message, env, fakeDeps(202, calls));
    expect(message.rejected).toEqual(["Recipient not accepted"]);
    expect(calls).toHaveLength(0);
  });

  it("accepts the hosted domain in any letter case", async () => {
    const calls: Call[] = [];
    const message = fakeMessage(raw, "a@b.example", "KPI@Mail.CellScribe.Example");
    await handleEmail(message, env, fakeDeps(202, calls));
    expect(calls).toHaveLength(1);
  });

  it("refuses a message over the size limit without reading it", async () => {
    const calls: Call[] = [];
    const message = fakeMessage(raw, undefined, undefined, MAX_MESSAGE_BYTES + 1);
    await handleEmail(message, env, fakeDeps(202, calls));
    expect(message.rejected).toEqual(["Message too large"]);
    expect(calls).toHaveLength(0);
  });

  it("accepts a message of exactly the limit", async () => {
    const calls: Call[] = [];
    const message = fakeMessage(raw, undefined, undefined, MAX_MESSAGE_BYTES);
    await handleEmail(message, env, fakeDeps(202, calls));
    expect(calls).toHaveLength(1);
  });

  it("ends on 2xx without a rejection", async () => {
    const message = fakeMessage(raw);
    await handleEmail(message, env, fakeDeps(202));
    expect(message.rejected).toEqual([]);
  });

  it("rejects on 401 and 413 with a short reason", async () => {
    const a = fakeMessage(raw);
    await handleEmail(a, env, fakeDeps(401));
    expect(a.rejected).toEqual(["Message not accepted"]);
    const b = fakeMessage(raw);
    await handleEmail(b, env, fakeDeps(413));
    expect(b.rejected).toEqual(["Message too large"]);
  });

  it.each([429, 500, 503])("throws on %i so the platform retries", async (status) => {
    const message = fakeMessage(raw);
    await expect(handleEmail(message, env, fakeDeps(status))).rejects.toThrow();
    expect(message.rejected).toEqual([]);
  });

  it("throws on a network failure", async () => {
    const message = fakeMessage(raw);
    await expect(handleEmail(message, env, fakeDeps(new TypeError("down")))).rejects.toThrow();
  });
});
// Tests of the handler's decisions: domain, size and each class of answer.
