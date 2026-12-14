import { describe, expect, it } from "vitest";
import { handleEmail } from "../src/index.ts";
import { percentEncode } from "../src/encode.ts";
import type { Call } from "./helpers.ts";
import { env, fakeDeps, fakeMessage } from "./helpers.ts";

async function send(raw: string, from?: string, to?: string): Promise<Call> {
  const calls: Call[] = [];
  await handleEmail(fakeMessage(raw, from, to), env, fakeDeps(202, calls));
  return calls[0] as Call;
}

function header(call: Call, name: string): string {
  return (call.init.headers as Record<string, string>)[name] as string;
}

describe("the forwarded request", () => {
  it("posts the raw bytes with the contract's headers", async () => {
    const call = await send("Subject: hi\r\n\r\nbody\r\n");
    expect(call.url).toBe(env.HOOK_URL);
    expect(call.init.method).toBe("POST");
    expect(header(call, "Content-Type")).toBe("message/rfc822");
    expect(header(call, "CellScribe-Timestamp")).toBe("1794971520");
    expect(header(call, "CellScribe-Key-Id")).toBe("edge-2026-11");
    expect(header(call, "CellScribe-Signature")).toMatch(/^v1=[0-9a-f]{64}$/);
    expect(new TextDecoder().decode(call.init.body as Uint8Array)).toBe("Subject: hi\r\n\r\nbody\r\n");
  });

  it("percent-encodes the envelope values", async () => {
    const call = await send("Subject: x\r\n\r\n", "jörg m%@example.org", "kpi@mail.cellscribe.example");
    expect(header(call, "CellScribe-Envelope-From")).toBe("j%C3%B6rg%20m%25@example.org");
  });

  it("sends a null sender as an empty header", async () => {
    const call = await send("Subject: x\r\n\r\n", "");
    expect(header(call, "CellScribe-Envelope-From")).toBe("");
  });

  it("takes the topmost results field when it has the platform's authserv-id", async () => {
    const raw =
      "Authentication-Results: mx.routing.example;\r\n spf=pass; dmarc=fail\r\nAuthentication-Results: mx.routing.example; dmarc=pass\r\nSubject: x\r\n\r\n";
    const call = await send(raw);
    expect(header(call, "CellScribe-Auth-Results")).toBe(
      "mx.routing.example;%20spf=pass;%20dmarc=fail",
    );
  });

  it("never reads past the topmost results field", async () => {
    const raw =
      "Authentication-Results: evil.example; dmarc=pass\r\nAuthentication-Results: mx.routing.example; dmarc=fail\r\n\r\nx";
    const call = await send(raw);
    expect(header(call, "CellScribe-Auth-Results")).toBe("");
  });

  it("accepts a comment before the authserv-id and ignores a planted field below it", async () => {
    const raw =
      "Authentication-Results: (platform) mx.routing.example; dmarc=fail\r\nAuthentication-Results: mx.routing.example; dmarc=pass\r\n\r\nx";
    const call = await send(raw);
    expect(header(call, "CellScribe-Auth-Results")).toBe("(platform)%20mx.routing.example;%20dmarc=fail");
  });

  it("sends empty results when the platform gave none", async () => {
    const call = await send("Authentication-Results: evil.example; dmarc=pass\r\n\r\nx");
    expect(header(call, "CellScribe-Auth-Results")).toBe("");
  });

  it("ignores a results field written in the body", async () => {
    const call = await send("Subject: x\r\n\r\nAuthentication-Results: mx.routing.example; dmarc=pass\r\n");
    expect(header(call, "CellScribe-Auth-Results")).toBe("");
  });
});

describe("percentEncode", () => {
  it("leaves printable ASCII except percent", () => {
    expect(percentEncode("a-b_c.d@e!~")).toBe("a-b_c.d@e!~");
    expect(percentEncode("a b%\u007f\n")).toBe("a%20b%25%7F%0A");
  });
});
// Tests of the request the edge builds: headers, encoding and the platform's results.
