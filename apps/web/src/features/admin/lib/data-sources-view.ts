import {
  circleCheckGlyph,
  circlePauseGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
} from "@/components/ui/icons";
import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { Source, SourceState } from "../schemas/data-sources-schema";
import type { DataSourcesWords } from "./data-sources-words";

type Tone = "success" | "warning" | "critical" | "neutral";

const LOOKS: Readonly<Record<SourceState, { tone: Tone; icon: Glyph }>> = {
  receiving: { tone: "success", icon: circleCheckGlyph },
  ready: { tone: "success", icon: circleCheckGlyph },
  waiting: { tone: "neutral", icon: clockGlyph },
  late: { tone: "warning", icon: clockGlyph },
  paused: { tone: "neutral", icon: circlePauseGlyph },
  failing: { tone: "critical", icon: circleXGlyph },
  disconnected: { tone: "critical", icon: circleXGlyph },
};

export const stateLook = (state: SourceState) => LOOKS[state];

export function dayTime(value: string, zone: string): string {
  return `${formatInstantDayWithYear(value, zone)} · ${formatClock(value, zone)}`;
}

function lineValues(source: Source, zone: string) {
  const file = source.last_file;
  return {
    date: file ? dayTime(file.received_at, zone) : "",
    usual: source.usual_arrival ?? "",
    name: displayName(source.paused_by?.name ?? ""),
    file: displayName(file?.name ?? ""),
    time: source.mailbox ? formatClock(source.mailbox.state_since, zone) : "",
  };
}

export function stateLine(
  source: Source,
  zone: string,
  words: DataSourcesWords,
): string {
  const lines = words.pillLines;
  if (source.state === "waiting" && source.kind === "upload") {
    return lines.waitingUploads;
  }
  const values = lineValues(source, zone);
  if (source.state === "paused" && source.paused_at) {
    values.date = dayTime(source.paused_at, zone);
  }
  return fillTemplate(lines[source.state], values);
}

export function lastFileText(
  source: Source,
  zone: string,
  words: DataSourcesWords,
): string {
  const file = source.last_file;
  if (!file) return words.rows.noFile;
  const state = words.fileStates[file.state];
  const name = displayName(file.name);
  if (file.uploaded_by) {
    return fillTemplate(words.rows.uploadedLine, {
      file: name,
      name: displayName(file.uploaded_by.name),
      date: dayTime(file.received_at, zone),
      state,
    });
  }
  if (file.health_score === null) {
    return fillTemplate(words.rows.fileLineNoScore, { file: name, state });
  }
  return fillTemplate(words.rows.fileLine, {
    file: name,
    state,
    score: file.health_score,
  });
}
// J7's source views (J7 §8): each state's pill tone and icon, its line, and the last file's row in the workspace's zone.
