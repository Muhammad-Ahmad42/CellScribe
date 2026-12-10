import en from "../messages/en.json" with { type: "json" };

export type Messages = typeof en;
export type MessageValues = Readonly<Record<string, string | number>>;

export const messages: Messages = en;

const PLACEHOLDER = /\{(\w+)\}/g;

export function fill(template: string, values: MessageValues = {}): string {
  return template.replace(PLACEHOLDER, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Missing value for {${name}} in "${template}"`);
    return String(value);
  });
}
// Reads the email copy from messages/en.json and fills its {name} placeholders, failing on a missing value.
