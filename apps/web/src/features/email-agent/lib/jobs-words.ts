import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const forms = group(["one", "other"]);
const states = ["running", "waiting", "failed"] as const;

const jobsNamespace = z.object({
  ...group([
    "title",
    "line",
    "heading",
    "hint",
    "caption",
    "stateLabel",
    "dash",
    "notStarted",
    "attempt",
    "attemptLine",
    "stepLine",
    "retry",
    "retryName",
    "needsRoles",
    "viewOnlyLead",
    "viewOnly",
    "error",
    "announce",
  ]).shape,
  states: group(["all", ...states]),
  columns: group(["job", "step", "state", "attempt", "when"]),
  when: group([
    "since",
    "waiting",
    "retryAt",
    "failed",
    "longWait",
    "longWaitMark",
  ]),
  time: z.object({
    ...group(["minutes", "hours", "days"]).shape,
    minutesLong: forms,
    hoursLong: forms,
    daysLong: forms,
  }),
  pills: group(states),
  failure: forms,
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: forms,
  }),
  banners: z.object({
    ...group(["failed", "pausedLead", "paused", "refresh"]).shape,
    failedLead: forms,
  }),
  empty: z.object({
    ...group(["title", "line", "filteredLine", "showAll"]).shape,
    filteredTitle: group(states),
  }),
  side: group(["title", "line", "emptyTitle", "emptyLine", "row", "error"]),
  toasts: z.object({
    ...group([
      "queued",
      "failed",
      "tryAgain",
      "notFailed",
      "gone",
      "forbidden",
      "rateLimited",
    ]).shape,
    causes: group(["timeout", "network", "server"]),
  }),
});

const messagesSchema = z.object({
  "email-agent": z.object({ jobs: jobsNamespace }),
});

export type JobsWords = z.infer<typeof jobsNamespace>;

export function jobsWords(messages: unknown): JobsWords {
  return messagesSchema.parse(messages)["email-agent"].jobs;
}
// F4's words (F4 §8) from the email-agent namespace, checked by Zod on the server.
