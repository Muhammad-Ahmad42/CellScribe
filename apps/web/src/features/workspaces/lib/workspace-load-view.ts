import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate, formatClock, formatShortDay } from "@/lib/format";

import type {
  OrganisationWorkspace,
  WorkspaceLoadBrief,
  WorkspaceLoadState,
} from "../schemas/organisation-workspaces-schema";
import type { OrganisationWorkspacesWords } from "./organisation-workspaces-words";

type Tone = "success" | "neutral" | "critical" | "warning";

export type LoadView =
  | {
      kind: "pill";
      tone: Tone;
      icon: Glyph;
      word: string;
      name: string;
      tip: string;
    }
  | { kind: "dash"; reason: string };

type LoadWords = OrganisationWorkspacesWords["load"];

const LOOKS: Readonly<Record<WorkspaceLoadState, [Tone, Glyph]>> = {
  analysed: ["success", circleCheckGlyph],
  analysing: ["neutral", clockGlyph],
  analysis_failed: ["critical", circleXGlyph],
  load_failed: ["critical", circleXGlyph],
  partial: ["warning", triangleAlertGlyph],
  not_arrived: ["neutral", clockGlyph],
  stale: ["warning", triangleAlertGlyph],
};

function wordOf(load: WorkspaceLoadBrief, zone: string, words: LoadWords) {
  const time = load.finished_at ? formatClock(load.finished_at, zone) : "";
  const day = load.last_day ? formatShortDay(load.last_day) : "";
  const loaded = load.files_loaded ?? 0;
  const expected = load.files_expected ?? loaded;
  const values = { time, day, loaded, expected, zone };
  const template = {
    analysed: words.analysed,
    analysing: words.analysing,
    analysis_failed: words.analysisFailed,
    load_failed: words.loadFailed,
    partial: words.partial,
    not_arrived: words.notArrived,
    stale: words.stale,
  }[load.state];
  const word = fillTemplate(template, values);
  const analysed = load.state === "analysed" && time;
  const name = analysed ? fillTemplate(words.analysedName, values) : word;
  return { word, name };
}

export function loadView(
  row: OrganisationWorkspace,
  words: OrganisationWorkspacesWords,
): LoadView {
  const { load, time_zone: zone } = row;
  if (!load) {
    const reason =
      row.load_unavailable === "error"
        ? fillTemplate(words.loadErrorReason, { workspace: row.name })
        : words.notMemberReason;
    return { kind: "dash", reason };
  }
  const [tone, icon] = LOOKS[load.state];
  const { word, name } = wordOf(load, zone, words.load);
  const day = load.day ? formatShortDay(load.day) : null;
  const tip = day
    ? fillTemplate(words.load.tip, { day, zone })
    : fillTemplate(words.load.tipNoDay, { zone });
  return { kind: "pill", tone, icon, word, name, tip };
}
// I1's load cell (I1 §8): the Pill's tone, icon and word in D1's words, its name with the zone, its tooltip, or a dash with its reason.
