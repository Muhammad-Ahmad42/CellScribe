import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const EMAIL_TYPES = [
  "kpi_report",
  "analysis_request",
  "complaint",
  "alarm_notice",
  "change_completed",
  "management_request",
  "unknown",
] as const;

const wordsSchema = z.object({
  page: group([
    "title",
    "line",
    "auditLink",
    "tabsLabel",
    "viewOnlyLead",
    "viewOnly",
  ]),
  tabs: group(["agent", "approvers", "senders"]),
  form: group([
    "save",
    "discard",
    "auditLine",
    "saving",
    "saveFailed",
    "timeout",
    "changedLead",
    "changed",
    "mfaLead",
    "mfa",
    "mfaAction",
    "forbidden",
    "rateLimited",
    "retry",
  ]),
  errors: group(["agent", "approvers", "allowlist", "fileRules"]),
  agent: z.object({
    ...group([
      "levelTitle",
      "levelLine",
      "observe",
      "observeLine",
      "advise",
      "adviseLine",
      "askTitle",
      "floorLabel",
      "floorHelp",
      "floorOption",
      "rulesTitle",
      "rulesLine",
      "listLabel",
      "listHelp",
      "listMissing",
      "openLists",
      "reviewerFirst",
      "kpiHelp",
      "kpiListsHelp",
      "analysisHelp",
      "fixedLine",
      "observeBannerLead",
      "observeBanner",
      "saved",
    ]).shape,
    types: group(EMAIL_TYPES),
    switchNames: group(["kpi_report", "analysis_request"]),
    ruleText: group([
      "kpiOwn",
      "kpiReviewer",
      "analysisOwn",
      "analysisReviewer",
    ]),
  }),
  approvers: group([
    "title",
    "line",
    "placeholder",
    "option",
    "add",
    "remove",
    "removeFrom",
    "selectName",
    "someone",
    "careTitle",
    "careLine",
    "careAdd",
    "careType",
    "careSelectName",
    "personMissing",
    "personTwice",
    "notAllowed",
    "saved",
  ]),
  senders: group([
    "title",
    "line",
    "openQuarantine",
    "pattern",
    "patternPlaceholder",
    "patternHelp",
    "note",
    "notePlaceholder",
    "noteHelp",
    "add",
    "caption",
    "sender",
    "addedBy",
    "added",
    "actions",
    "domain",
    "remove",
    "removeName",
    "addedAt",
    "addedByLine",
    "more",
    "moreLoaded",
    "moreFailed",
    "emptyTitle",
    "emptyLine",
    "emptyAction",
    "patternMissing",
    "patternShape",
    "patternLength",
    "noteLength",
    "alreadyAllowed",
    "addedToast",
    "removedToast",
    "undo",
    "backToast",
    "removeFailed",
    "backFailed",
    "retry",
  ]),
  files: group([
    "title",
    "line",
    "allowed",
    "allowedFor",
    "size",
    "sizeFor",
    "sizeOption",
    "limits",
    "noneAllowed",
    "saved",
  ]),
});

export type AgentSettingsWords = z.infer<typeof wordsSchema>;

const messagesSchema = z.object({
  "email-agent": z.looseObject({}),
});

export function agentSettingsWords(settings: unknown): AgentSettingsWords {
  const parsed = messagesSchema.parse(settings);
  return wordsSchema.parse(parsed["email-agent"]);
}
// J10's words from the server's messages (settings.email-agent), checked by Zod so a missing string fails the build, not the page.
