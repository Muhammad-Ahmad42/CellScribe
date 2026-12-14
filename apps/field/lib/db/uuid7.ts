import { getRandomBytes } from "expo-crypto";

const TIME_BYTES = 6;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export function uuid7(now: number = Date.now()): string {
  const bytes = new Uint8Array(16);
  bytes.set(getRandomBytes(16));
  let time = now;
  for (let index = TIME_BYTES - 1; index >= 0; index -= 1) {
    bytes[index] = time % 256;
    time = Math.floor(time / 256);
  }
  bytes[6] = 112 + ((bytes[6] ?? 0) % 16);
  bytes[8] = 128 + ((bytes[8] ?? 0) % 64);
  const hex = toHex(bytes);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export function randomHex(byteCount: number): string {
  return toHex(getRandomBytes(byteCount));
}
// UUIDv7 row ids made on the phone from the clock and expo-crypto's random bytes, and random hex for the old key helper.
