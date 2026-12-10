import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import type { Notice, UploadRow } from "../store/upload-rows";
import { summarise } from "./upload-summary";
import { rowView } from "./upload-view";
import type { UploadProgressWords } from "./upload-words";

function finishedLine(
  row: UploadRow,
  words: UploadProgressWords,
  zone: string,
) {
  const { announce } = words.panel;
  const { name, state } = row;
  if (state.kind === "duplicate") {
    const at = state.existing.loaded_at;
    return fillTemplate(announce.refused, {
      name,
      date: formatInstantDay(at, zone),
      time: formatClock(at, zone),
    });
  }
  if (state.kind === "received" && state.file.state === "loaded") {
    const score = state.file.health_score ?? "—";
    return fillTemplate(announce.loaded, { name, score });
  }
  const line = rowView(row, words.rows, zone, true).line ?? "";
  return fillTemplate(announce.failed, { name, line });
}

export function noticeLine(
  notice: Notice,
  rows: readonly UploadRow[],
  words: UploadProgressWords,
  zone: string,
): string | null {
  const { announce } = words.panel;
  const name = notice.row?.name ?? "";
  switch (notice.kind) {
    case "started":
    case "closed":
      return announce[notice.kind];
    case "uploaded":
    case "stopped":
      return fillTemplate(announce[notice.kind], { name });
    case "finished":
      return notice.row ? finishedLine(notice.row, words, zone) : null;
    case "allDone": {
      const { loaded, count } = summarise(rows);
      return fillTemplate(announce.allDone, { loaded, count });
    }
    case "rateLimited":
      return null;
  }
}

export function failedToast(
  notice: Notice,
  words: UploadProgressWords,
  zone: string,
): string | null {
  const row = notice.row;
  if (notice.kind !== "finished" || !row) return null;
  const view = rowView(row, words.rows, zone, true);
  if (view.pill?.tone !== "critical") return null;
  const line = view.line ?? "";
  return fillTemplate(words.panel.failedToast, { name: row.name, line });
}
// What O11's one announcer says for each notice (O11 §12), never a percentage, and the alert toast for a file that failed while hidden.
