import type { Note, NumberCheck, Segment } from "../lib/worklist-types";
import { figure, NOTE_BODY } from "./note-nr04122";

const KNOWN = new Map(
  NOTE_BODY.flatMap((part) =>
    "figure" in part ? [[part.figure.text, part.figure.fact_id] as const] : [],
  ),
);

const FIGURE = /(?<![\w.:-])(\d+(?:\.\d+)?%|\d{2}:\d{2}|22)(?![\w:%]|\.\d)/g;

function segmentOf(text: string): Segment {
  const fact = KNOWN.get(text);
  if (fact) return figure(text, fact);
  return { figure: { text, fact_id: "none", check: "held" } };
}

function segmentsOf(text: string): Segment[] {
  const parts = text.split(FIGURE);
  return parts
    .map((part, index) => (index % 2 ? segmentOf(part) : { text: part }))
    .filter((part) => "figure" in part || part.text !== "");
}

function checkOf(body: readonly Segment[]): NumberCheck {
  const figures = body.flatMap((part) =>
    "figure" in part ? [part.figure] : [],
  );
  const held = figures.filter((item) => item.check === "held");
  return {
    matched: figures.length - held.length,
    total: figures.length,
    mismatches: held.map((item) => ({
      figure: item.text,
      source_value: "no such figure",
    })),
  };
}

const HELD_BACK = {
  action: "approve",
  code: "figure_held",
  reason: "A figure doesn't match its source rows.",
  required_roles: [],
} as const satisfies Note["withheld_actions"][number];

export function checkedText(note: Note, text: string): Note {
  const body = segmentsOf(text);
  const number_check = checkOf(body);
  const held = number_check.mismatches.length > 0;
  const actions = note.allowed_actions.filter((item) => item !== "approve");
  const others = note.withheld_actions.filter(
    (item) => item.code !== "figure_held",
  );
  const mayApprove = !held && !others.some((item) => item.action === "approve");
  return {
    ...note,
    body,
    number_check,
    allowed_actions: mayApprove ? [...actions, "approve"] : actions,
    withheld_actions: held ? [...others, { ...HELD_BACK }] : others,
  };
}
// Mock only: the number check run again on an edited text: a known figure matches, any other is held back, and so is the approval.
