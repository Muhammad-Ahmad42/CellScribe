import { fillTemplate, type TemplateValues } from "@/lib/format";

export interface TimedLine {
  text: string;
  at: string | null;
}

const MARK = "{time}";

export const plainLine = (text: string): TimedLine => ({ text, at: null });

export function timedLine(
  template: string,
  at: string,
  values: TemplateValues = {},
): TimedLine {
  const text = template
    .split(MARK)
    .map((part) => fillTemplate(part, values))
    .join(MARK);
  return { text, at };
}

export function aroundTime({ text }: TimedLine): [string, string] {
  const [before = "", ...after] = text.split(MARK);
  return [before, after.join(MARK)];
}
// A line of copy with a time in it (F5 §12): its words filled in, the place of the time kept, so the page can set a time element there.
