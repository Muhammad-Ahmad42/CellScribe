import { isRecord, matchesShape, type ShapeOf, type ShapeSpec } from "./shape";

const TOOLBAR_WORDS = {
  title: "text",
  toggle: "text",
  hint: "text",
  sections: {
    appearance: "text",
    person: "text",
    data: "text",
    actions: "text",
    errors: "text",
  },
  theme: "text",
  themes: { dark: "text", light: "text" },
  solid: "text",
  role: "text",
  roles: "names",
  workspace: "text",
  release: "text",
  releases: "names",
  clock: "text",
  clocks: "names",
  scenario: "text",
  scenarios: "names",
  sources: "names",
  override: "text",
  inherit: "text",
  variant: "text",
  variants: "names",
  endingSoon: "text",
  endNow: "text",
  events: "text",
  eventNames: "names",
  noErrors: "text",
  clearErrors: "text",
  resetChoices: "text",
  hide: "text",
} as const satisfies ShapeSpec;

export type ToolbarWords = ShapeOf<typeof TOOLBAR_WORDS>;

export type NameWords = Readonly<Record<string, string>>;

export function nameOf(words: NameWords, key: string): string {
  return words[key] ?? key;
}

export function readToolbarWords(raw: unknown): ToolbarWords {
  const words = isRecord(raw) && "toolbar" in raw ? raw.toolbar : raw;
  if (!matchesShape(TOOLBAR_WORDS, words)) {
    throw new TypeError(
      "The toolbar's words in messages/en/dev.json are incomplete.",
    );
  }
  return words;
}
// The toolbar's words from messages/en/dev.json, checked against their shape, since the root layout passes them as plain message data.
