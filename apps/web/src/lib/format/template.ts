import { formatCount } from "./numbers";

export type TemplateValues = Readonly<Record<string, string | number>>;

export interface PluralForms {
  one: string;
  other: string;
}

const rules = new Intl.PluralRules("en");

export function fillTemplate(template: string, values: TemplateValues): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    if (value === undefined) return whole;
    return typeof value === "number" ? formatCount(value) : value;
  });
}

export function pluralTemplate(
  forms: PluralForms,
  count: number,
  values: TemplateValues = {},
): string {
  const form = rules.select(count) === "one" ? forms.one : forms.other;
  return fillTemplate(form, { count, ...values });
}
// Message templates filled on the client (06 §12): named values put in, a number as a grouped count, and the one or other form.
