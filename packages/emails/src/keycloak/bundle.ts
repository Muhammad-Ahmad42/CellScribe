import type { MessageEntry } from "./message-entries.ts";

const PLACEHOLDER = /\{(\w+)\}/g;

function escapeProperty(value: string): string {
  return [...value]
    .map((character) => {
      if (character === "\\") return "\\\\";
      const code = character.codePointAt(0) ?? 0;
      if (code < 0x80) return character;
      return [...String.fromCodePoint(code)].map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`).join("");
    })
    .join("");
}

export function toMessageFormat(entry: MessageEntry): string {
  const quoted = entry.text.replaceAll("'", "''");
  return quoted.replace(PLACEHOLDER, (_match, name: string) => `{${entry.placeholders.indexOf(name)}}`);
}

export function messageBundle(entries: readonly MessageEntry[]): string {
  const used = entries.filter((entry, index) => entries.findIndex((other) => other.bundleKey === entry.bundleKey) === index);
  const lines = used.map((entry) => `${entry.bundleKey}=${escapeProperty(toMessageFormat(entry))}`);
  return [...lines, "# CellScribe's copy for Keycloak's M2 and M3, generated from packages/emails/messages/en.json.", ""].join("\n");
}

export const THEME_PROPERTIES = ["parent=base", "locales=en", "# The CellScribe email theme for Keycloak: M2 and M3 here, every other email from the base theme.", ""].join("\n");
// Writes the theme's message bundle in Java MessageFormat (numbered placeholders, doubled apostrophes) and its theme.properties.
