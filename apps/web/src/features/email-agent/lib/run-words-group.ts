import * as z from "@/lib/zod";

export const word = z.string().check(z.minLength(1));

export function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

export const names = <K extends string>(keys: readonly K[]) =>
  z.record(z.enum(keys as [K, ...K[]]), word);

export const forms = group(["one", "other"]);
// The helpers F3's words schemas share: a group of required words, a record of words by name, and plural forms.
