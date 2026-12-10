import { now as clockNow } from "@/lib/clock";

export function retryAfterSeconds(
  value: unknown,
  now: number = clockNow(),
): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  if (/^\d+$/.test(text)) return Number(text);
  const at = Date.parse(text);
  if (Number.isNaN(at)) return null;
  return Math.max(0, Math.ceil((at - now) / 1000));
}
// Reads a Retry-After header as seconds to wait, from a number of seconds or an HTTP date.
