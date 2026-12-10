import * as z from "@/lib/zod";

export const text = z.string().check(z.minLength(1));

export function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

export const plural = group(["one", "other"]);
// The Zod parts of E2's, E3's and O11's words: one line of copy, a group of named lines, and a plural's one and other forms.
