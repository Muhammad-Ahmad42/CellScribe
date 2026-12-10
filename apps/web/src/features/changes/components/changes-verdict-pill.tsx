import { Pill, type PillLook } from "@/components/ui/pill";
import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  hourglassGlyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";

import { atText } from "../lib/changes-text";
import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow, ChangeVerdictState } from "../schemas/changes-schema";

const LOOKS: Record<ChangeVerdictState, PillLook> = {
  waiting_for_window: { tone: "neutral", icon: clockGlyph },
  checking: { tone: "neutral", icon: hourglassGlyph },
  pass: { tone: "success", icon: circleCheckGlyph },
  fail: { tone: "critical", icon: circleXGlyph },
  not_enough_data: { tone: "outline", icon: statusUnknownGlyph },
};

const DECIDED = new Set<ChangeVerdictState>([
  "pass",
  "fail",
  "not_enough_data",
]);

type ChangesVerdictPillProps = {
  row: ChangeRow;
  zone: string;
  words: ChangesWords;
};

function mistOf({ row, zone, words }: ChangesVerdictPillProps) {
  const state = row.verdict_state;
  if (row.status === "planned" && row.planned_at) {
    return atText(row.planned_at, zone, words.when.plannedFor);
  }
  if (state === "waiting_for_window" && row.after_window_end) {
    return atText(row.after_window_end, zone, words.verdicts.judged, false);
  }
  if (!state || !DECIDED.has(state)) return null;
  return row.accepted ? words.verdicts.accepted : words.verdicts.notAccepted;
}

function pillOf(row: ChangeRow, words: ChangesWords) {
  const state = row.verdict_state;
  if (row.status === "cancelled" || !state) {
    return {
      look: { tone: "outline" } as PillLook,
      word: words.when.cancelled,
    };
  }
  if (row.status === "planned") {
    return { look: { tone: "neutral" } as PillLook, word: words.when.planned };
  }
  return { look: LOOKS[state], word: words.verdicts[state] };
}

export function ChangesVerdictPill(props: ChangesVerdictPillProps) {
  const mist = mistOf(props);
  const { look, word } = pillOf(props.row, props.words);
  return (
    <span className="flex flex-col items-start gap-stack-tight">
      <Pill {...look}>{word}</Pill>
      {mist ? (
        <span className="text-meta text-text-muted tabular-nums">{mist}</span>
      ) : null}
    </span>
  );
}
// D9's verdict (D9 §8, 05 §3.3): the pill with its icon and word, and the Mist line: judged when, planned for, or accepted or not.
