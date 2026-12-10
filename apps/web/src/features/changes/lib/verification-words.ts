import * as z from "@/lib/zod";

import {
  BANNER_KEYS,
  BEFORE_AFTER_KEYS,
  CELL_KEYS,
  FACT_KEYS,
  FIELD_KEYS,
  HISTORY_KEYS,
  KPI_KEYS,
  METHOD_KEYS,
  RESULT_KEYS,
  STATE_KEYS,
  TOAST_KEYS,
  TOP_KEYS,
  VERDICT_KEYS,
} from "./verification-word-keys";

type Keys<S extends string> = S extends `${infer Head} ${infer Tail}`
  ? Head | Keys<Tail>
  : S;

const word = z.string().check(z.minLength(1));

function strings<const S extends string>(keys: S) {
  const names = keys.split(" ") as Keys<S>[];
  return z.object(
    Object.fromEntries(names.map((key) => [key, word])) as Record<
      Keys<S>,
      typeof word
    >,
  );
}

export const verificationWordsSchema = z.object({
  ...strings(TOP_KEYS).shape,
  states: strings(STATE_KEYS),
  results: strings(RESULT_KEYS),
  banners: strings(BANNER_KEYS),
  beforeAfter: strings(BEFORE_AFTER_KEYS),
  kpis: strings(KPI_KEYS),
  cells: strings(CELL_KEYS),
  field: strings(FIELD_KEYS),
  verdict: strings(VERDICT_KEYS),
  toasts: strings(TOAST_KEYS),
  method: strings(METHOD_KEYS),
  facts: strings(FACT_KEYS),
  history: strings(HISTORY_KEYS),
});

export type VerificationWords = z.infer<typeof verificationWordsSchema>;

const messagesSchema = z.object({
  changes: z.object({ "change-verification": verificationWordsSchema }),
});

export function verificationWords(messages: unknown): VerificationWords {
  return messagesSchema.parse(messages).changes["change-verification"];
}
// D10's words (D10 §8, §12), read from the changes.change-verification namespace on the server and checked by Zod.
