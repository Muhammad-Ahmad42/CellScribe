const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const chunk =
      ((bytes[index] ?? 0) << 16) |
      ((bytes[index + 1] ?? 0) << 8) |
      (bytes[index + 2] ?? 0);
    const count = Math.min(4, Math.ceil(((bytes.length - index) * 8) / 6));
    for (let shift = 0; shift < count; shift += 1)
      text += ALPHABET[(chunk >> (18 - shift * 6)) & 63];
  }
  return text;
}

export function fromBase64Url(text: string): string {
  const plain = text.replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  let bits = 0;
  let value = 0;
  let escaped = "";
  for (const letter of plain) {
    value = ((value << 6) | ALPHABET.indexOf(letter)) & 0xffffff;
    bits += 6;
    if (bits < 8) continue;
    bits -= 8;
    escaped += `%${((value >> bits) & 255).toString(16).padStart(2, "0")}`;
  }
  return decodeURIComponent(escaped);
}
// Base64url without padding, both ways: the device token's 43 characters and the ID token's claims.
