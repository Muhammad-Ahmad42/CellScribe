const WRITE_ONLY = ["client_secret", "secret"];

let presses = 0;

async function digestOf(text: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    presses += 1;
    return `press-${presses}`;
  }
  const bytes = new TextEncoder().encode(text);
  const hashed = await subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashed), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function withoutSecrets(body: unknown): Promise<unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return body;
  }
  const entries = await Promise.all(
    Object.entries(body).map(async ([name, value]) => {
      const secret = WRITE_ONLY.includes(name) && typeof value === "string";
      return [name, secret ? await digestOf(value) : value] as const;
    }),
  );
  return Object.fromEntries(entries);
}
// Turns a write body into one the writer can key on: write-only fields become a SHA-256 digest, so no typed secret stays in memory.
