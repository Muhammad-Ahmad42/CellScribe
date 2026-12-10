import { fillTemplate, formatCount, formatNumber } from "@/lib/format";

import type { SendWords } from "./send-words";

const KILOBYTE = 1024;
const MEGABYTE = KILOBYTE * KILOBYTE;

export type FileSize = { text: string; spoken: string };

export function fileSize(bytes: number, words: SendWords["size"]): FileSize {
  if (bytes < MEGABYTE) {
    const size = formatCount(Math.max(1, Math.round(bytes / KILOBYTE)));
    return {
      text: fillTemplate(words.kilobytes, { size }),
      spoken: fillTemplate(words.spokenKilobytes, { size }),
    };
  }
  const size = formatNumber(bytes / MEGABYTE, 1);
  return {
    text: fillTemplate(words.megabytes, { size }),
    spoken: fillTemplate(words.spokenMegabytes, { size }),
  };
}
// A file's size as O6 shows it (O6 §6): "184 KB" under 1 MB, "1.1 MB" above, and the words a screen reader says.
