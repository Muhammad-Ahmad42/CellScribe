const encoder = new TextEncoder();
const decoder = new TextDecoder();
const IV_BYTES = 12;

function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const padded = text.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function keyOf(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function seal(secret: string, value: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await keyOf(secret),
    encoder.encode(value),
  );
  const joined = new Uint8Array(IV_BYTES + body.byteLength);
  joined.set(iv);
  joined.set(new Uint8Array(body), IV_BYTES);
  return toBase64Url(joined);
}

export async function open(
  secret: string,
  sealed: string,
): Promise<string | null> {
  try {
    const joined = fromBase64Url(sealed);
    const body = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: joined.slice(0, IV_BYTES) },
      await keyOf(secret),
      joined.slice(IV_BYTES),
    );
    return decoder.decode(body);
  } catch {
    return null;
  }
}

export function randomToken(bytes = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function challengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(verifier),
  );
  return toBase64Url(new Uint8Array(digest));
}
// AES-GCM sealing of cookie text with a key derived from the session secret, and the random and PKCE helpers, all on Web Crypto.
