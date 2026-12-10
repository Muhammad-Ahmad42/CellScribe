import type { Messages } from "../messages.ts";
import { FRAME_KEYS, KEYCLOAK_EMAILS, LENGTH_SAMPLE, type KeycloakEmail } from "./theme-emails.ts";

export interface MessageEntry {
  namespace: string;
  key: string;
  bundleKey: string;
  text: string;
  placeholders: readonly string[];
  token: string;
}

type MessageTable = Record<string, Record<string, string>>;

const PLACEHOLDER = /\{(\w+)\}/g;

const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

function placeholdersOf(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER)].map((match) => match[1] ?? ""))];
}

function tokenFor(text: string, index: number): string {
  const sampleLength = text.replace(PLACEHOLDER, (_match, name: string) => LENGTH_SAMPLE[name] ?? "").length;
  const stem = `KCMSG${String(index).padStart(2, "0")}`;
  return stem + "Z".repeat(Math.max(1, sampleLength - stem.length));
}

function entry(namespace: string, key: string, text: string, index: number, email?: KeycloakEmail): MessageEntry {
  const bundleKey = email !== undefined && key === "subject" ? email.subjectKey : `cellscribe${capital(namespace)}${capital(key)}`;
  return { namespace, key, bundleKey, text, placeholders: placeholdersOf(text), token: tokenFor(text, index) };
}

function tableOf(messages: Messages): MessageTable {
  return { frame: messages.frame, verifyEmail: messages.verifyEmail, passwordReset: messages.passwordReset };
}

export function messageEntries(messages: Messages): MessageEntry[] {
  const table = tableOf(messages);
  const frame = FRAME_KEYS.map((key) => ({ namespace: "frame", key, email: undefined }));
  const emails = KEYCLOAK_EMAILS.flatMap((email) => Object.keys(table[email.namespace] ?? {}).map((key) => ({ namespace: email.namespace, key, email })));
  return [...frame, ...emails].map((item, index) => entry(item.namespace, item.key, table[item.namespace]?.[item.key] ?? "", index, item.email));
}

export function tokenisedMessages(messages: Messages, entries: readonly MessageEntry[]): Messages {
  const copy = structuredClone(messages);
  const table = tableOf(copy);
  for (const item of entries) {
    const namespace = table[item.namespace];
    if (namespace !== undefined) namespace[item.key] = item.token;
  }
  return copy;
}
// The copy of Keycloak's M2 and M3: each message's bundle key, its placeholders in order, and a token as long as its text.
