import { createStore } from "zustand";

import { type FilesService, filesService } from "../services";
import { type ActionParts, keepRows, rowActions } from "./upload-actions";
import { createDesk } from "./upload-desk";
import { markUploads } from "./uploads-presence";
import { createUploadRunner } from "./upload-runner";
import { isFinished, isQueued, isWaiting, type UploadRow } from "./upload-rows";
import {
  NO_UPLOADS,
  type UploadsActions,
  type UploadsState,
  type UploadsStore,
} from "./uploads-state";

export {
  type PanelChoice,
  UPLOADS_KEY,
  type UploadsState,
  type UploadsStore,
} from "./uploads-state";

const refused = (row: UploadRow) => row.state.kind === "refused";

type ListActions = Omit<UploadsActions, keyof ReturnType<typeof rowActions>>;

function listActions(parts: ActionParts): ListActions {
  const { desk, runner, files, set, get } = parts;
  const keep = (test: (row: UploadRow) => boolean) =>
    keepRows(parts, get().rows.filter(test));
  return {
    remove: (key) => keep((row) => row.key !== key),
    clearFinished: () => keep((row) => !isFinished(row)),
    dropWaiting: () => keep((row) => !isWaiting(row) && !refused(row)),
    follow: runner.follow,
    followAll: runner.followAll,
    close() {
      set({ visible: false });
      desk.notify("closed");
    },
    show: (onUploads) =>
      set({ visible: true, choice: { expanded: true, onUploads } }),
    choose: (choice) => set({ choice }),
    reset() {
      runner.stop();
      files.clear();
      set(NO_UPLOADS);
    },
  };
}

export function createUploadsStore(
  workspaceId: string,
  service: FilesService = filesService,
): UploadsStore {
  markUploads(workspaceId);
  return createStore<UploadsState>()((set, get) => {
    const files = new Map<string, File>();
    const desk = createDesk({ workspaceId, service, files, set, get });
    const runner = createUploadRunner(desk);
    const parts = { desk, runner, files, set, get };
    return { ...NO_UPLOADS, ...rowActions(parts), ...listActions(parts) };
  });
}

export const sendingAny = (rows: readonly UploadRow[]) =>
  rows.some((row) => isQueued(row) || row.state.kind === "uploading");
// The uploads store in the workspace's registry (E3, O11): the rows of this visit, files kept in memory only, O11's place and notices.
