import * as z from "@/lib/zod";

const word = z.string();
const table = z.record(z.string(), z.string());
const plural = z.object({ one: word, other: word });

const kindsSchema = z.object({
  approval: z.object({ titles: table, line: word }),
  alert: z.object({ title: word, below: word, above: word }),
  reportSent: z.object({ titles: table, line: word }),
  analysisFinished: z.object({
    title: word,
    line: word,
    issues: z.object({ none: word, one: word, other: word }),
  }),
  quarantineHeld: z.object({ title: word, line: word }),
  serviceAlert: z.object({ titles: table, lines: table }),
  replySendFailed: z.object({ title: word, line: word }),
  reportNotBuilt: z.object({ title: word, line: word, reasons: table }),
  handOver: z.object({ title: word, line: word }),
  auditChainBroken: z.object({ title: word, line: word }),
  adminAssigned: z.object({ title: word, line: word }),
});

const menuSchema = z.object({
  title: word,
  markAllRead: word,
  preferences: word,
  showOlder: word,
  unread: word,
  decided: word,
  gone: word,
  goneTooltip: word,
  zone: word,
  yesterday: word,
  dated: word,
  empty: z.object({ title: word, line: word }),
  noWorkspace: z.object({ title: word, line: word }),
  error: z.object({ title: word }),
  older: z.object({ loaded: plural, failed: word }),
  markAllFailed: word,
  kinds: kindsSchema,
});

const sharedSchema = z.object({
  holdReasons: table,
  emailTypes: table,
});

const causeSchema = z.object({
  timeout: word,
  network: word,
  server: word,
  rateLimited: word,
});

export type NotificationsWords = z.infer<typeof menuSchema> &
  z.infer<typeof sharedSchema> & {
    cause: z.infer<typeof causeSchema>;
    reference: string;
    retry: string;
    trigger: { label: string; unread: string; notLoaded: string };
  };

export type RawWords = (key: string) => unknown;

export function notificationsWords(
  account: RawWords,
  common: RawWords,
  states: RawWords,
  shell: RawWords,
): NotificationsWords {
  return {
    ...menuSchema.parse(account("notifications")),
    ...sharedSchema.parse({
      holdReasons: common("holdReasons"),
      emailTypes: common("emailTypes"),
    }),
    cause: causeSchema.parse(states("cause")),
    reference: word.parse(states("reference")),
    retry: word.parse(states("retry")),
    trigger: z
      .object({ label: word, unread: word, notLoaded: word })
      .parse(shell("counts.notifications")),
  };
}
// O3's words: the account namespace's notifications, the shared hold reasons and email types, the shared error lines and the bell's names.
