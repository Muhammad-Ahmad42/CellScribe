import type { MessageEntry } from "./message-entries.ts";
import { SENTINEL_LINK, type KeycloakEmail } from "./theme-emails.ts";

export type TemplateFormat = "HTML" | "plainText";

const FTL_SYNTAX = /\$\{|#\{|<#|<\/#|<@|<\/@/;
const LEFTOVER = /KCMSG\d+Z|kcsentinel/;

export function messageCall(entry: MessageEntry, args: Readonly<Record<string, string>>): string {
  const values = entry.placeholders.map((name) => {
    const expression = args[name];
    if (expression === undefined) throw new Error(`No Keycloak value for {${name}} in ${entry.bundleKey}`);
    return expression;
  });
  return `\${msg(${[JSON.stringify(entry.bundleKey), ...values].join(", ")})}`;
}

export function toFtl(rendered: string, entries: readonly MessageEntry[], email: KeycloakEmail, format: TemplateFormat, closing: string): string {
  if (FTL_SYNTAX.test(rendered)) throw new Error(`The ${email.template} render holds FTL syntax`);
  let body = rendered;
  for (const entry of entries.filter((item) => body.includes(item.token))) body = body.split(entry.token).join(messageCall(entry, email.args));
  body = body.split(SENTINEL_LINK).join("${link}");
  if (LEFTOVER.test(body)) throw new Error(`The ${email.template} render holds text that is not in the message bundle`);
  return [`<#ftl output_format="${format}">`, ...email.assigns, body, `<#-- ${closing} -->`, ""].join("\n");
}
// Turns a render with message tokens into a Keycloak FTL template: msg() calls, the action link, and auto-escaping for HTML.
