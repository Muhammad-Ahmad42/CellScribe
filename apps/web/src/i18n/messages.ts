import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

type Messages = { [key: string]: string | Messages };

export const LOCALES = ["en"] as const;

export type Locale = (typeof LOCALES)[number];

const ROOT = join(process.cwd(), "messages");

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : entry.name.endsWith(".json")
        ? [join(dir, entry.name)]
        : [],
  );
}

function place(target: Messages, path: string[], value: Messages) {
  const [head, ...rest] = path;
  if (!head) return;
  if (!rest.length) {
    const held = target[head];
    target[head] = typeof held === "object" ? { ...held, ...value } : value;
    return;
  }
  const next = (target[head] ??= {});
  if (typeof next !== "string") place(next, rest, value);
}

export function loadMessages(locale: Locale): Messages {
  if (!LOCALES.includes(locale)) throw new Error("Unknown locale");
  const base = join(ROOT, locale);
  const messages: Messages = {};
  for (const file of files(base)) {
    const path = relative(base, file)
      .replace(/\.json$/, "")
      .split(/[\\/]/);
    place(messages, path, JSON.parse(readFileSync(file, "utf8")) as Messages);
  }
  return messages;
}
// Reads every message file of a locale into one tree: messages/en/gallery/buttons.json becomes the gallery.buttons namespace, merged.
