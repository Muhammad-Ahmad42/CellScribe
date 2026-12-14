const encoder = new TextEncoder();

export function percentEncode(value: string): string {
  let out = "";
  for (const byte of encoder.encode(value)) {
    const plain = byte >= 0x21 && byte <= 0x7e && byte !== 0x25;
    out += plain
      ? String.fromCharCode(byte)
      : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
  }
  return out;
}

export function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
// Percent-encoding for the signed headers and lower-case hex for digests.
