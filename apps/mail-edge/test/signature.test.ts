import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { handleEmail } from "../src/index.ts";
import { sha256Hex, sign } from "../src/sign.ts";
import vectors from "./signature-vectors.json" with { type: "json" };
import type { Call } from "./helpers.ts";
import { env, fakeDeps, fakeMessage } from "./helpers.ts";

const encoder = new TextEncoder();

describe("known-answer signatures", () => {
  it.each(vectors.vectors)("matches the vector: $name", async (vector) => {
    const body = encoder.encode(vector.body) as Uint8Array<ArrayBuffer>;
    expect(await sha256Hex(body)).toBe(vector.body_sha256);
    const values = {
      timestamp: vector.timestamp,
      keyId: vector.key_id,
      envelopeFrom: vector.envelope_from,
      envelopeTo: vector.envelope_to,
      authResults: vector.auth_results,
    };
    expect(await sign(vectors.key, values, body)).toBe(vector.signature);
  });

  it("signs what a verifier recomputes from the sent request", async () => {
    const calls: Call[] = [];
    const raw = "From: a@b.example\r\nSubject: x\r\n\r\nhello\r\n";
    await handleEmail(fakeMessage(raw), env, fakeDeps(202, calls));
    const sent = calls[0] as Call;
    const h = sent.init.headers as Record<string, string>;
    const body = sent.init.body as Uint8Array<ArrayBuffer>;
    const hash = (await sha256Hex(body)).toString();
    const text = [
      "v1",
      h["CellScribe-Timestamp"],
      h["CellScribe-Key-Id"],
      h["CellScribe-Envelope-From"],
      h["CellScribe-Envelope-To"],
      h["CellScribe-Auth-Results"],
      hash,
    ].join("\n");
    const expected = `v1=${createHmac("sha256", env.SIGNING_KEY).update(text).digest("hex")}`;
    expect(h["CellScribe-Signature"]).toBe(expected);
  });

  it("changes the signature when any signed part changes", async () => {
    const base = { timestamp: "1794971520", keyId: "k", envelopeFrom: "a", envelopeTo: "b", authResults: "" };
    const body = encoder.encode("x");
    const first = await sign("secret", base, body);
    expect(await sign("secret", { ...base, envelopeTo: "c" }, body)).not.toBe(first);
    expect(await sign("secret", base, encoder.encode("y"))).not.toBe(first);
    expect(await sign("other", base, body)).not.toBe(first);
  });
});
// Known-answer signature tests, reading the vector file the API's tests read too.
