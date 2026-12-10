import * as z from "@/lib/zod";

import {
  ABOUT_KEYS,
  CAPACITY_KEYS,
  CHANGES_KEYS,
  ISSUES_KEYS,
  KPI_KEYS,
  NEIGHBOURS_KEYS,
  TOP_KEYS,
} from "./cell-page-word-keys";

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

export const cellPageWordsSchema = z.object({
  ...strings(TOP_KEYS).shape,
  states: strings("critical major minor normal no_data"),
  severity: strings("critical major minor"),
  tabs: strings("overview kpis issues neighbours changes capacity"),
  about: strings(ABOUT_KEYS),
  dayIssues: strings(
    "title openAll none noneLine noDay kpi nowVsNormal severity",
  ),
  kpi: strings(KPI_KEYS),
  issues: z.object({
    ...strings(ISSUES_KEYS).shape,
    triage: strings("new assigned watching dismissed"),
  }),
  neighbours: z.object({
    ...strings(NEIGHBOURS_KEYS).shape,
    kinds: strings("neighbour_outage failing_handover_pair overshooting"),
  }),
  changes: z.object({
    ...strings(CHANGES_KEYS).shape,
    kinds: strings(
      "parameter_change hardware_change software_upgrade alarm registered_change kpi_drop",
    ),
  }),
  capacity: strings(CAPACITY_KEYS),
  stale: strings("lead line lineNoUsual open"),
  more: strings("showMore loaded failed retry"),
});

export type CellPageWords = z.infer<typeof cellPageWordsSchema>;

const messagesSchema = z.object({
  network: z.object({ "cell-page": cellPageWordsSchema }),
});

export function cellPageWords(messages: unknown): CellPageWords {
  return messagesSchema.parse(messages).network["cell-page"];
}
// D5's words (D5 §8, §12), read from the network.cell-page namespace on the server and checked by Zod.
