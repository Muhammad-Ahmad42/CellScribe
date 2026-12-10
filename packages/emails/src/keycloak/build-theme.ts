import type { Messages } from "../messages.ts";
import { messageBundle, THEME_PROPERTIES } from "./bundle.ts";
import { toFtl } from "./ftl.ts";
import { messageEntries } from "./message-entries.ts";
import { KEYCLOAK_EMAILS, THEME_FILES, type KeycloakNamespace } from "./theme-emails.ts";

export interface EmailRender {
  html: string;
  text: string;
}

export type ThemeRenders = Readonly<Record<KeycloakNamespace, EmailRender>>;

export function buildTheme(messages: Messages, renders: ThemeRenders): Map<string, string> {
  const entries = messageEntries(messages);
  const files = new Map<string, string>([
    [THEME_FILES.theme, THEME_PROPERTIES],
    [THEME_FILES.bundle, messageBundle(entries)],
  ]);
  for (const email of KEYCLOAK_EMAILS) {
    const render = renders[email.namespace];
    const closing = `${email.label}, generated from packages/emails by "pnpm run theme:keycloak"; edit the React Email source, not this file.`;
    files.set(THEME_FILES.html(email), toFtl(render.html, entries, email, "HTML", closing));
    files.set(THEME_FILES.text(email), toFtl(render.text, entries, email, "plainText", closing));
  }
  return files;
}
// Builds every file of the Keycloak email theme from M2's and M3's token renders: theme.properties, the bundle and the FTL templates.
