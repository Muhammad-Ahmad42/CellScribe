import { fillTemplate, formatNumber } from "@/lib/format";

import {
  REPLY_TEXT_LONG,
  REPLY_TEXT_MAX,
  REPLY_TEXT_MISSING,
} from "../schemas/reply-edit-schema";
import type { ReplyWords } from "./reply-words";

export function textError(
  key: string | undefined,
  words: ReplyWords["editor"],
): string | undefined {
  if (key === REPLY_TEXT_MISSING) return words.missing;
  if (key === REPLY_TEXT_LONG) {
    return fillTemplate(words.tooLong, { max: formatNumber(REPLY_TEXT_MAX) });
  }
  return key;
}
// The words under F5's editor (F5 §8): its own for an empty or too long text, or the API's message as it came.
