import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const workloadSchema = z.object({
  ...group(["title", "crumbs", "overview", "line", "dash"]).shape,
  ...group(["loadFailed", "unassigned"]).shape,
  zone: group(["tip", "hidden"]),
  cards: group([
    "openIssues",
    "notAssigned",
    "waiting",
    "oldest",
    "nothingWaiting",
    "turnaround",
    "median",
    "notEnough",
  ]),
  people: group([
    "title",
    "hint",
    "openWorklist",
    "caption",
    "region",
    "cards",
  ]),
  columns: group([
    "person",
    "openIssues",
    "notes",
    "approvals",
    "longestWait",
    "turnaround",
    "action",
  ]),
  wait: group([
    "minutes",
    "hours",
    "days",
    "issue",
    "approval",
    "none",
    "noDecisions",
  ]),
  sort: z.object({
    ...group(["label", "live"]).shape,
    options: z.record(z.string(), text),
  }),
  summary: z.object({
    issues: plural,
    notes: plural,
    approvals: plural,
    ...group(["longest", "turnaround"]).shape,
  }),
  queue: z.object({
    ...group([
      "head",
      "headUnassigned",
      "region",
      "caption",
      "showing",
      "openAll",
      "loadFailed",
      "empty",
    ]).shape,
    ...group(["cell", "afterCell", "severity", "waiting"]).shape,
    ...group(["reassign", "reassignCell", "reassignPerson", "assignTo"]).shape,
    severities: group(["critical", "major", "minor"]),
  }),
  toasts: group(["reassigned", "failed", "conflict"]),
  banners: group([
    "partialLead",
    "partialBody",
    "partialAction",
    "staleLead",
    "staleBody",
    "staleAction",
  ]),
  empty: group(["title", "line"]),
  viewOnly: group(["lead", "body"]),
});

export type TeamWorkloadWords = z.infer<typeof workloadSchema>;

export function teamWorkloadWords(raw: unknown): TeamWorkloadWords {
  return z.object({ "team-workload": workloadSchema }).parse(raw)[
    "team-workload"
  ];
}
// The words of H2 (H2 §8) from messages/en/manager/team-workload.json, checked by Zod.
