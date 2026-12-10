import type { FilesService } from "../services";
import type { Desk } from "./upload-follow";
import { unqueued, type UploadRow } from "./upload-rows";
import type { UploadsData, UploadsState } from "./uploads-state";

const NOTICES_KEPT = 30;

export interface DeskParts {
  workspaceId: string;
  service: FilesService;
  files: Map<string, File>;
  set(partial: Partial<UploadsData>): void;
  get(): UploadsState;
}

export function createDesk(parts: DeskParts): Desk {
  const { workspaceId, service, files, set, get } = parts;
  let counter = 0;
  return {
    workspaceId,
    service,
    rows: () => get().rows,
    file: (key) => files.get(key),
    patch(key, change) {
      let changed: UploadRow | null = null;
      const rows = get().rows.map((row) => {
        if (row.key !== key) return row;
        changed = change(row);
        return changed;
      });
      set({ rows });
      return changed;
    },
    unqueueAll: () => set({ rows: get().rows.map(unqueued) }),
    refuse: (error) => set({ denied: error, visible: false }),
    notify(kind, row = null, seconds) {
      counter += 1;
      const notice = { id: counter, kind, row, seconds: seconds ?? null };
      set({ notices: [...get().notices, notice].slice(-NOTICES_KEPT) });
    },
  };
}
// The uploads store's desk for its runner: read and patch rows, unqueue them, refuse on a 403, and add a notice for O11.
