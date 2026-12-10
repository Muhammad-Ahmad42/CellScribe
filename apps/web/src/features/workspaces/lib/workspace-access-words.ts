import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

const group = <K extends string>(...keys: K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

const forms = group("one", "other");

const accessWordsSchema = z.object({
  page: z.object({
    ...group("title", "line", "add", "zone", "loading", "errorTitle").shape,
    ...group("changed", "changedLine", "mfaLead", "mfa", "verify").shape,
    count: forms,
  }),
  filter: group("label", "all"),
  table: z.object({
    ...group("caption", "captionOne", "list", "person", "workspace").shape,
    ...group("role", "since", "actions", "you", "phoneLine").shape,
    ...group("change", "changeFor", "remove", "removeFor", "roleFor").shape,
    ...group("save", "cancel").shape,
  }),
  empty: group("title", "titleOne", "line", "add", "all"),
  more: group("show", "failed", "loaded"),
  form: z.object({
    ...group("label", "person", "workspace", "role", "noOne").shape,
    ...group("personPlaceholder", "workspacePlaceholder").shape,
    ...group("rolePlaceholder", "someone", "invite", "inviteEnd").shape,
    ...group("submit").shape,
    ...group("cancel", "choicesFailed", "addFailed").shape,
    errors: group("person", "workspace", "role", "exists", "roleNotOffered"),
  }),
  working: group("adding", "changing", "removing"),
  toasts: z.object({
    ...group("added", "changed", "removed", "changeFailed").shape,
    ...group("removeFailed", "forbidden", "ended", "retry").shape,
  }),
  remove: z.object({
    ...group("title", "body", "bodyOwn", "synced", "neverSynced").shape,
    ...group("keep", "confirm", "openFailed").shape,
    phones: forms,
  }),
});

export type WorkspaceAccessWords = z.infer<typeof accessWordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ "workspace-access": z.looseObject({}) }),
});

export function workspaceAccessWords(messages: unknown): WorkspaceAccessWords {
  const { settings } = messagesSchema.parse(messages);
  return accessWordsSchema.parse(settings["workspace-access"]);
}
// The words of I2 (I2 §8), read from the settings.workspace-access messages on the server and checked by Zod.
