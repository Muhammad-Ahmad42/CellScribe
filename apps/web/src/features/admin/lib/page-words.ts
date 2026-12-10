import * as z from "@/lib/zod";

export const word = z.string().check(z.minLength(1));
export const forms = z.object({ one: word, other: word });

const group = <K extends string>(keys: readonly K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

export const pageWordsSchema = z.object({
  title: word,
  crumbs: word,
  crumbSetup: word,
  line: word,
  back: word,
  invite: word,
  caption: word,
  list: word,
  loading: word,
  errorTitle: word,
  columns: group(["email", "role", "workspace", "state", "date"]),
  states: group(["waiting", "joined", "expired", "withdrawn"]),
  dates: group(["expires", "expired", "joined", "withdrawn"]),
  rowLine: word,
  empty: group(["title", "line", "action"]),
  more: group(["show", "failed", "loaded"]),
  side: group(["title", "send", "join", "resend", "zone", "users"]),
});

export type PageWords = z.infer<typeof pageWordsSchema>;
// The words of B6 (B6 §8), read from the invitations namespace on the server and checked by Zod.
