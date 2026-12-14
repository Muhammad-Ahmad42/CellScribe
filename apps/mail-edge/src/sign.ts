import { toHex } from "./encode.ts";

const encoder = new TextEncoder();

export interface SignedValues {
  timestamp: string;
  keyId: string;
  envelopeFrom: string;
  envelopeTo: string;
  authResults: string;
}

export async function sha256Hex(body: Uint8Array<ArrayBuffer>): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", body));
}

export function signingString(values: SignedValues, bodyHash: string): string {
  return [
    "v1",
    values.timestamp,
    values.keyId,
    values.envelopeFrom,
    values.envelopeTo,
    values.authResults,
    bodyHash,
  ].join("\n");
}

export async function sign(
  secret: string,
  values: SignedValues,
  body: Uint8Array<ArrayBuffer>,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const text = signingString(values, await sha256Hex(body));
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(text));
  return `v1=${toHex(mac)}`;
}
// The hook's signature: HMAC-SHA256 over seven LF-joined lines, as the contract defines.
