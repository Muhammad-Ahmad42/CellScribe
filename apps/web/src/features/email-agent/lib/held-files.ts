import { displayName, fillTemplate } from "@/lib/format";

import type { QuarantineWords } from "./quarantine-words";

const MEGABYTE = 1_000_000;
const KILOBYTE = 1_000;
const NAME_LIMIT = 34;
const TAIL = 12;

export function middleTruncate(name: string, limit = NAME_LIMIT): string {
  const shown = displayName(name);
  if (shown.length <= limit) return shown;
  const dot = shown.lastIndexOf(".");
  const keep = dot > 0 && shown.length - dot <= TAIL ? shown.length - dot : 0;
  const tail = Math.max(keep + 6, TAIL);
  const head = shown.slice(0, limit - tail - 1);
  return `${head}…${shown.slice(shown.length - tail)}`;
}

export function sizeText(bytes: number, words: QuarantineWords["files"]) {
  if (bytes >= MEGABYTE) {
    const size = (bytes / MEGABYTE).toFixed(1);
    return fillTemplate(words.size, { size });
  }
  const size = String(Math.max(1, Math.round(bytes / KILOBYTE)));
  return fillTemplate(words.sizeSmall, { size });
}

export function typeText(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLocaleUpperCase() : "FILE";
}
// A held file as the panel shows it (F7 §4.2): its name cut in the middle with the extension kept, its type and its size in decimal MB.
