import {
  circleCheckGlyph,
  circleXGlyph,
  type Glyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { FileStatus } from "../schemas/upload-schema";
import type { UploadRowWords } from "./upload-words";

export type RowAction =
  | { kind: "remove" | "stop" | "retry" | "mapping" }
  | { kind: "health"; loadId: string };

export interface RowPill {
  tone: "success" | "warning" | "critical";
  icon: Glyph;
  label: string;
}

export interface RowPart {
  status: string | null;
  muted: boolean;
  pill: RowPill | null;
  line: string | null;
  action: RowAction | null;
  progress: { value: number; text: string | null } | null;
}

export const NOTHING: RowPart = {
  status: null,
  muted: false,
  pill: null,
  line: null,
  action: null,
  progress: null,
};

const ICONS: Readonly<Record<RowPill["tone"], Glyph>> = {
  success: circleCheckGlyph,
  warning: triangleAlertGlyph,
  critical: circleXGlyph,
};

export const pillOf = (tone: RowPill["tone"], label: string): RowPill => ({
  tone,
  label,
  icon: ICONS[tone],
});

export const healthOf = (loadId: string | null): RowAction | null =>
  loadId ? { kind: "health", loadId } : null;

function loadedLine(file: FileStatus, words: UploadRowWords) {
  const { days, health_score: score } = file;
  const first = days ? formatShortDay(days.first) : "";
  const last = days ? formatShortDay(days.last) : "";
  const span =
    first === last ? first : fillTemplate(words.lines.range, { first, last });
  if (score === null) return span || null;
  return fillTemplate(words.lines.loaded, { score, days: span });
}

function failedPart(file: FileStatus, words: UploadRowWords): RowPart {
  const { lines, pills } = words;
  const traceId = file.reason?.trace_id ?? "";
  const code = file.reason?.code;
  const failed = { ...NOTHING, pill: pillOf("critical", pills.failed) };
  if (file.state === "infected" || code === "malware_found") {
    const line = fillTemplate(lines.infected, { traceId });
    return { ...NOTHING, pill: pillOf("critical", pills.notLoaded), line };
  }
  if (code === "format_not_recognised") {
    const action = { kind: "mapping" } as const;
    return { ...failed, line: lines.formatNotRecognised, action };
  }
  if (code === "type_not_allowed" || code === "archive_limits") {
    return { ...failed, line: file.reason?.text ?? null };
  }
  if (code === "rows_rejected") {
    const count = file.reason?.rows_rejected ?? 0;
    const line = fillTemplate(lines.rowsRejected, { count });
    return { ...failed, line, action: healthOf(file.load_id) };
  }
  return {
    ...failed,
    line: fillTemplate(lines.attemptsExhausted, { traceId }),
  };
}

export function receivedPart(file: FileStatus, words: UploadRowWords): RowPart {
  if (file.state === "loaded") {
    return {
      ...NOTHING,
      pill: pillOf("success", words.pills.loaded),
      line: loadedLine(file, words),
      action: healthOf(file.load_id),
    };
  }
  if (file.state === "failed" || file.state === "infected") {
    return failedPart(file, words);
  }
  const status = words.steps[file.step ?? "waiting_for_scan"];
  return { ...NOTHING, status, progress: { value: 100, text: status } };
}
// How a received file reads (E3 §8): its server step under a full bar, or Loaded, Failed or Not loaded with its line and its link.
