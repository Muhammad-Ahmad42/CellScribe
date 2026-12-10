import { NAV_ENTRY_LIST } from "@/config/navigation";
import * as z from "@/lib/zod";

const word = z.string();

const chromeSchema = z.object({
  trigger: word,
  heading: word,
  support: word,
  lines: z.object({ member: word, admin: word, noMembership: word }),
  serviceHealth: word,
  contactSupport: word,
  serviceStatus: word,
  newTab: word,
});

export type HelpPageWords = { title: string; text: string };

export type HelpMenuWords = z.infer<typeof chromeSchema> & {
  pages: Readonly<Record<string, HelpPageWords>>;
};

export function helpMenuWords(shell: (key: string) => unknown): HelpMenuWords {
  const pages = NAV_ENTRY_LIST.flatMap((entry) => {
    if (!entry.help) return [];
    const title = word.safeParse(shell(entry.title));
    const text = word.safeParse(shell(entry.help));
    if (!title.success || !text.success) return [];
    return [[entry.id, { title: title.data, text: text.data }] as const];
  });
  return {
    ...chromeSchema.parse(shell("helpMenu")),
    pages: Object.fromEntries(pages),
  };
}
// O4's words from the shell namespace: the panel's own, and each page's title and help text from its navigation entry's keys.
