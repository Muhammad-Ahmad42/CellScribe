import {
  type AccessWords,
  fillWords,
} from "@/components/feedback/access-words";
import { AREA_IDS, type NavId, SETTINGS_GROUPS } from "@/config/navigation";
import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

export const frameTextSchema = z.object({
  main: text,
  skip: text,
  home: text,
  wordmark: text,
  switchWorkspace: text,
  help: text,
  account: text,
  openMenu: text,
  closeMenu: text,
  menu: text,
  more: text,
  iconTooltip: text,
  paused: text,
  pausedAnnounce: text,
  resumedAnnounce: text,
  signOutFailed: text,
  menuFailed: text,
});

export const frameMessagesSchema = z.object({
  frame: frameTextSchema,
  counts: z.object({
    approvals: z.object({ waiting: text, notLoaded: text, tooltip: text }),
    notifications: z.object({ label: text, unread: text, notLoaded: text }),
  }),
  titles: z.object({
    areas: z.record(z.enum(AREA_IDS), text),
    settings: z.record(z.enum(SETTINGS_GROUPS), text),
  }),
});

type FrameMessages = z.infer<typeof frameMessagesSchema>;

export interface PluralWords {
  zero: string;
  one: string;
  other: string;
}

export type FrameText = z.infer<typeof frameTextSchema>;

export interface FrameWords extends FrameText {
  locale: string;
  areas: FrameMessages["titles"]["areas"];
  groups: FrameMessages["titles"]["settings"];
  pages: Readonly<Partial<Record<NavId, string>>>;
  counts: FrameMessages["counts"];
  announce: { approvals: PluralWords; unread: PluralWords };
  access: AccessWords;
}

export const COUNT_MARK = "{count}";

export function announceCount(
  words: PluralWords,
  locale: string,
  count: number,
): string {
  if (count === 0) return words.zero;
  if (new Intl.PluralRules(locale).select(count) === "one") return words.one;
  const shown = new Intl.NumberFormat(locale).format(count);
  return words.other.replace(COUNT_MARK, shown);
}

const SAMPLE = 7_654_321;

export function pluralWords(
  say: (count: number) => string,
  locale: string,
): PluralWords {
  const marker = new Intl.NumberFormat(locale).format(SAMPLE);
  return {
    zero: say(0),
    one: say(1),
    other: say(SAMPLE).replace(marker, COUNT_MARK),
  };
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase())
    .join("");
}

export { fillWords };
// The frame's words (C1 §12), read on the server and passed down, with the live region's plural forms and the avatar's initials.
