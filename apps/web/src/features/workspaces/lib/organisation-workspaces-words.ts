import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const wordsSchema = z.object({
  ...group(["title", "lineOperator", "lineMsp", "create", "createReason"])
    .shape,
  ...group(["caption", "region", "notMember", "noAdmin", "dash"]).shape,
  ...group(["notMemberReason", "loadErrorReason", "error", "more"]).shape,
  moreFailed: text,
  moreLoaded: plural,
  people: plural,
  columns: group(["workspace", "region", "people", "load", "actions"]),
  load: group([
    "analysed",
    "analysedName",
    "analysing",
    "analysisFailed",
    "loadFailed",
    "partial",
    "notArrived",
    "stale",
    "tip",
    "tipNoDay",
  ]),
  actions: group([
    "open",
    "openName",
    "openNotMember",
    "openNoAccess",
    "access",
    "accessName",
    "accessReason",
    "assign",
    "assignName",
  ]),
  assign: group([
    "done",
    "timeout",
    "failed",
    "forbidden",
    "conflict",
    "rateLimited",
    "retry",
    "open",
    "mfaLead",
    "mfa",
    "verify",
  ]),
  partial: z.object({ lead: plural, body: text, retry: text }),
  noAdminBanner: z.object({ lead: plural, body: plural }),
  empty: group(["title", "line"]),
});

export type OrganisationWorkspacesWords = z.infer<typeof wordsSchema>;

export function organisationWorkspacesWords(
  raw: unknown,
): OrganisationWorkspacesWords {
  return z.object({ workspaces: wordsSchema }).parse(raw).workspaces;
}
// I1's words (I1 §8) from the settings.workspaces namespace, checked by Zod.
