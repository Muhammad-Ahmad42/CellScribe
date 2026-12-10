import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import type { RowState, UploadRow } from "../store/upload-rows";
import { megabytes } from "./file-checks";
import {
  healthOf,
  NOTHING,
  pillOf,
  receivedPart,
  type RowPart,
} from "./upload-file-view";
import type { UploadRowWords } from "./upload-words";

export type { RowAction, RowPill } from "./upload-file-view";

export type RowView = RowPart & { size: string };

interface Context {
  words: UploadRowWords;
  zone: string;
  onPanel: boolean;
}

type Parts = {
  [K in RowState["kind"]]: (
    state: Extract<RowState, { kind: K }>,
    context: Context,
  ) => RowPart;
};

const PARTS: Parts = {
  ready: (_, { words, onPanel }) =>
    onPanel
      ? { ...NOTHING, status: words.waiting, muted: true }
      : { ...NOTHING, status: words.ready, action: { kind: "remove" } },
  refused: ({ reason }, { words }) => {
    const large = reason === "too_large";
    const { pills, lines } = words;
    return {
      ...NOTHING,
      pill: pillOf("warning", large ? pills.tooLarge : pills.wrongType),
      line: large ? lines.tooLarge : lines.wrongType,
      action: { kind: "remove" },
    };
  },
  uploading: ({ percent }, { words }) => ({
    ...NOTHING,
    status: fillTemplate(words.uploading, { percent }),
    progress: { value: percent, text: null },
    action: { kind: "stop" },
  }),
  received: ({ file }, { words }) => receivedPart(file, words),
  duplicate: ({ existing }, { words, zone }) => ({
    ...NOTHING,
    pill: pillOf("warning", words.pills.duplicate),
    line: fillTemplate(words.lines.duplicate, {
      date: formatInstantDay(existing.loaded_at, zone),
      time: formatClock(existing.loaded_at, zone),
    }),
    action: healthOf(existing.load_id),
  }),
  broken: ({ cause }, { words }) => ({
    ...NOTHING,
    pill: pillOf("critical", words.pills.failed),
    line: cause === "network" ? words.lines.dropped : words.lines.server,
    action: { kind: "retry" },
  }),
};

type AnyPart = (state: RowState, context: Context) => RowPart;

function partOf(state: RowState, context: Context): RowPart {
  const part = PARTS[state.kind] as AnyPart;
  return part(state, context);
}

export function rowView(
  row: UploadRow,
  words: UploadRowWords,
  zone: string,
  onPanel = false,
): RowView {
  const part = partOf(row.state, { words, zone, onPanel });
  const size = fillTemplate(words.size, { size: megabytes(row.sizeBytes) });
  return { ...part, size };
}
// How one upload row reads on E3 and in O11 (E3 §8, O11 §8): its status or pill, its line, its progress and its one action.
