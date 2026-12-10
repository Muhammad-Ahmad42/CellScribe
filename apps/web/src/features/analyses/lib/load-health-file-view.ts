import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  historyGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatCount,
  formatInstantDay,
  type ZoneClock,
  zonedDay,
} from "@/lib/format";

import type { LoadFile } from "../schemas/load-health-schema";
import type { PillSpec } from "./load-health-view";
import type { LoadHealthWords } from "./load-health-words";

export type FileView = {
  key: string;
  name: string;
  via: string | null;
  received: string | null;
  time: string | null;
  rows: string;
  rejected: string | null;
  slashZero: string | null;
  nil: string | null;
  health: string | null;
  pill: PillSpec | null;
  step: string | null;
  tip: string | null;
  line: string | null;
  replaceLoadId: string | null;
};

const REPLACEABLE: readonly LoadFile["state"][] = ["loaded", "late", "failed"];

function pillFor(
  file: LoadFile,
  words: LoadHealthWords["files"],
): PillSpec | null {
  const { pills } = words;
  switch (file.state) {
    case "loaded":
      return {
        tone: "success",
        icon: circleCheckGlyph,
        label: pills.loaded,
      };
    case "late":
      return { tone: "warning", icon: clockGlyph, label: pills.late };
    case "failed":
      return { tone: "critical", icon: circleXGlyph, label: pills.failed };
    case "duplicate":
      return {
        tone: "warning",
        icon: triangleAlertGlyph,
        label: pills.duplicate,
      };
    case "superseded":
      return { tone: "outline", icon: historyGlyph, label: pills.replaced };
    case "not_received":
      return {
        tone: "warning",
        icon: triangleAlertGlyph,
        label: pills.notReceived,
      };
    default:
      return null;
  }
}

function stamp(value: string | null, clock: ZoneClock, words: LoadHealthWords) {
  if (!value) return { received: null, time: null };
  const time = formatClock(value, clock.zone);
  const today = zonedDay(clock.now, clock.zone) === zonedDay(value, clock.zone);
  const date = formatInstantDay(value, clock.zone);
  const received = today
    ? time
    : fillTemplate(words.files.receivedOn, { date, time });
  return { received, time };
}

function linesFor(file: LoadFile, clock: ZoneClock, words: LoadHealthWords) {
  const { lines } = words.files;
  const { zone } = clock;
  const at = (value: string | null) => (value ? formatClock(value, zone) : "");
  if (file.state === "late") {
    const values = { time: at(file.received_at), usual: file.usual_at ?? "" };
    return { tip: fillTemplate(lines.late, values), line: null };
  }
  if (file.state === "duplicate" && file.duplicate_of) {
    const loaded = file.duplicate_of.loaded_at;
    const values = { date: formatInstantDay(loaded, zone), time: at(loaded) };
    return { tip: null, line: fillTemplate(lines.duplicate, values) };
  }
  if (file.state === "superseded") {
    const values = {
      time: at(file.replaced_at),
      file: file.replaced_by_name ?? "",
    };
    return { tip: null, line: fillTemplate(lines.replaced, values) };
  }
  if (file.state === "not_received") {
    return {
      tip: null,
      line: fillTemplate(lines.notReceived, { time: at(file.expected_by) }),
    };
  }
  return { tip: null, line: null };
}

const count = (value: number | null) =>
  value === null ? null : formatCount(value);

export function fileViewOf(
  file: LoadFile,
  clock: ZoneClock,
  words: LoadHealthWords,
): FileView {
  const { files } = words;
  const { rows_rejected: rejected, health_score: score } = file;
  return {
    key: `${file.file_name}:${file.state}:${file.load_id ?? "none"}`,
    name: file.file_name,
    via: file.via ? files.via[file.via] : null,
    ...stamp(file.received_at, clock, words),
    rows: count(file.rows_read) ?? "—",
    rejected:
      rejected === null
        ? null
        : fillTemplate(files.rejected, { count: rejected }),
    slashZero: count(file.slash_zero),
    nil: count(file.nil),
    health: score === null ? null : fillTemplate(files.health, { score }),
    pill: pillFor(file, files),
    step:
      file.state === "checking" && file.step ? words.steps[file.step] : null,
    ...linesFor(file, clock, words),
    replaceLoadId: REPLACEABLE.includes(file.state) ? file.load_id : null,
  };
}
// One file's row of E4's Files table (E4 §4, §8): its words, times in the zone, state pill, tooltip or line, and its Replace.
