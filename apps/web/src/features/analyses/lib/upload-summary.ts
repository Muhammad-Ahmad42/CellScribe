import { type FileStatus } from "../schemas/upload-schema";
import {
  isFinal,
  isQueued,
  isWaiting,
  type UploadRow,
} from "../store/upload-rows";

export interface UploadSummary {
  count: number;
  done: number;
  sending: boolean;
  checking: boolean;
  loaded: number;
  failed: number;
  refused: number;
  finished: boolean;
}

const FAILED_FILE: readonly FileStatus["state"][] = ["failed", "infected"];

function outcomeOf(row: UploadRow): "loaded" | "failed" | "refused" | null {
  const { state } = row;
  if (state.kind === "duplicate") return "refused";
  if (state.kind === "broken") return "failed";
  if (state.kind !== "received") return null;
  if (state.file.state === "loaded") return "loaded";
  return FAILED_FILE.includes(state.file.state) ? "failed" : null;
}

export function summarise(rows: readonly UploadRow[]): UploadSummary {
  const sent = rows.filter((row) => row.sent);
  const outcomes = sent.map(outcomeOf);
  const tally = (kind: ReturnType<typeof outcomeOf>) =>
    outcomes.filter((outcome) => outcome === kind).length;
  const sending = sent.some(
    (row) => isQueued(row) || row.state.kind === "uploading",
  );
  return {
    count: sent.length,
    done: sent.filter((row) => !isQueued(row) && !isWaiting(row)).length,
    sending,
    checking: sent.some((row) => !isFinal(row)),
    loaded: tally("loaded"),
    failed: tally("failed"),
    refused: tally("refused"),
    finished: sent.length > 0 && sent.every(isFinal),
  };
}

export const waitingRows = (rows: readonly UploadRow[]) =>
  rows.filter(isWaiting);

export const totalBytes = (rows: readonly UploadRow[]) =>
  rows.reduce((sum, row) => sum + row.sizeBytes, 0);
// The counts E3's footer and O11's head show (E3 §8, O11 §8): files sent and done, still moving, loaded, failed and refused.
