import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);
const kinds = group(["procedure", "vendor_guide", "past_resolution"]);

const wordsSchema = z.object({
  ...group(["title", "line", "add", "addReason", "caption", "error"]).shape,
  search: z.object({
    ...group(["label", "placeholder", "region", "kindLabel", "all"]).shape,
    ...group(["failed", "clear"]).shape,
    count: plural,
    match: plural,
  }),
  kinds,
  filters: kinds,
  columns: group(["document", "added", "cited", "actions"]),
  added: group(["by", "noName", "noNameTip"]),
  cited: z.object({ count: plural, none: text }),
  index: group(["indexing", "failed", "failedTip"]),
  banner: group(["lead", "body"]),
  row: z.object({
    ...group(["open", "close", "loading", "error", "none"]).shape,
    ...group(["day", "openNote", "openNoteReason"]).shape,
  }),
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: plural,
  }),
  empty: group(["title", "line", "noMatchTitle", "noMatchLine"]),
  form: z.object({
    ...group(["title", "titleLabel", "titleHelp", "kindLabel"]).shape,
    ...group(["kindPlaceholder", "fileLabel", "filePrompt", "fileButton"])
      .shape,
    ...group(["fileHelp", "fileChosen", "uploading", "submit", "cancel"]).shape,
  }),
  problems: group([
    "title",
    "titleLong",
    "kind",
    "file",
    "fileType",
    "fileSize",
  ]),
  toast: group(["added", "failed", "retry", "rateLimited"]),
});

export type KnowledgeWords = z.infer<typeof wordsSchema>;

export function knowledgeWords(raw: unknown): KnowledgeWords {
  return z.object({ "knowledge-base": wordsSchema }).parse(raw)[
    "knowledge-base"
  ];
}
// The words of D12 (D12 §8) from the knowledge namespace, checked by Zod.
