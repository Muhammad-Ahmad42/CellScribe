import { checkFile, takeFiles, UPLOAD_LIMITS } from "../lib/file-checks";
import type { Desk } from "./upload-follow";
import type { UploadRunner } from "./upload-runner";
import {
  isFinal,
  isWaiting,
  type Replacement,
  type RowState,
  type UploadRow,
} from "./upload-rows";
import type {
  UploadsActions,
  UploadsData,
  UploadsState,
} from "./uploads-state";

export interface ActionParts {
  desk: Desk;
  runner: UploadRunner;
  files: Map<string, File>;
  set(partial: Partial<UploadsData>): void;
  get(): UploadsState;
}

type RowActions = Pick<
  UploadsActions,
  "add" | "upload" | "replace" | "stop" | "retry"
>;

function rowFor(file: File, replaces: Replacement | null): UploadRow {
  const check = checkFile(file);
  const state: RowState =
    check === "ready"
      ? { kind: "ready", queued: false }
      : { kind: "refused", reason: check };
  return {
    key: crypto.randomUUID(),
    idempotencyKey: crypto.randomUUID(),
    name: file.name,
    sizeBytes: file.size,
    sent: false,
    replaces,
    state,
  };
}

const queuedNow = (row: UploadRow): UploadRow =>
  isWaiting(row)
    ? { ...row, sent: true, state: { kind: "ready", queued: true } }
    : row;

export function keepRows(parts: ActionParts, rows: readonly UploadRow[]) {
  const { files, set, get } = parts;
  for (const key of files.keys()) {
    if (!rows.some((row) => row.key === key)) files.delete(key);
  }
  set({ rows, visible: get().visible && rows.some((row) => row.sent) });
}

function add(
  parts: ActionParts,
  chosen: readonly File[],
  replaces?: Replacement,
) {
  const { files, set, get } = parts;
  const open = get().rows.filter((row) => !isFinal(row)).length;
  const { taken, overflow } = takeFiles(chosen, UPLOAD_LIMITS.max_files - open);
  const made = taken.map((file) => {
    const row = rowFor(file, replaces ?? null);
    files.set(row.key, file);
    return row;
  });
  set({ rows: [...get().rows, ...made] });
  return { added: made.length, overflow };
}

export function rowActions(parts: ActionParts): RowActions {
  const { desk, runner, set, get } = parts;
  return {
    add: (chosen, replaces) => add(parts, chosen, replaces),
    upload() {
      if (!get().visible) desk.notify("started");
      set({ rows: get().rows.map(queuedNow), visible: true, denied: null });
      runner.pump();
    },
    replace(file, replaces) {
      add(parts, [file], replaces);
      get().upload();
    },
    stop(key) {
      const row = get().rows.find((each) => each.key === key);
      if (row?.state.kind !== "uploading") return;
      runner.abort(key);
      keepRows(
        parts,
        get().rows.filter((each) => each.key !== key),
      );
      desk.notify("stopped", row);
      runner.pump();
    },
    retry(key) {
      desk.patch(key, (row) =>
        row.state.kind === "broken"
          ? { ...row, state: { kind: "ready", queued: true } }
          : row,
      );
      runner.pump();
    },
  };
}
// The uploads store's row actions (E3 §7, O11 §7): add within the limits, upload in order, replace from E4, stop and retry.
