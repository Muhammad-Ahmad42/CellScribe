import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));
const names = z.record(z.string(), text);

const dataSchema = z.object({
  title: text,
  intro: text,
  session: z.object({
    heading: text,
    status: text,
    statuses: names,
    reason: text,
    reasons: names,
    person: text,
    workspace: text,
    role: text,
    flags: text,
    noFlags: text,
    noWorkspace: text,
    loading: text,
    errorTitle: text,
  }),
  counts: z.object({
    heading: text,
    approvals: text,
    approvalsReads: text,
    unreadReads: text,
  }),
  live: z.object({
    heading: text,
    connected: text,
    notConnected: text,
    paused: text,
  }),
  access: z.object({
    heading: text,
    gateShown: text,
    gateHidden: text,
    decide: text,
    reason: text,
  }),
  toast: z.object({ heading: text, show: text, message: text }),
  boundary: z.object({ heading: text, healthy: text, break: text }),
});

const statesSchema = z.object({
  section: z.object({ title: text, description: text }),
  cause: z.object({
    timeout: text,
    network: text,
    server: text,
    rateLimited: text,
  }),
  reference: text,
  retry: text,
});

const countsSchema = z.object({
  approvals: z.object({ waiting: text, notLoaded: text, tooltip: text }),
  notifications: z.object({ label: text, unread: text, notLoaded: text }),
});

const messagesSchema = z.object({
  dev: z.object({ data: dataSchema }),
  shell: z.object({ counts: countsSchema }),
  states: statesSchema,
});

export type DataWords = z.infer<typeof dataSchema>;
export type StateWords = z.infer<typeof statesSchema>;
export type CountWords = z.infer<typeof countsSchema>;

export interface DataPageWords {
  data: DataWords;
  states: StateWords;
  counts: CountWords;
}

export function readDataPageWords(messages: unknown): DataPageWords {
  const { dev, shell, states } = messagesSchema.parse(messages);
  return { data: dev.data, states, counts: shell.counts };
}
// The data page's words from the dev, shell and states messages, checked by Zod since they arrive as plain message data.
