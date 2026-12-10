import {
  type Glyph,
  mailGlyph,
  messageSquareGlyph,
  sendAltGlyph,
} from "@/components/ui/icons";

import type { Reply } from "../schemas/reply-schema";

export const KIND_ICONS: Readonly<Record<Reply["kind"], Glyph>> = {
  reply: mailGlyph,
  complaint_reply: messageSquareGlyph,
  external_reply: sendAltGlyph,
};

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase())
    .join("");
}
// A reply's kind as its pill's icon (E7 §4.2), and a sender's initials: the first two words that start with a letter.
