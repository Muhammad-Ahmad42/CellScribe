import type { StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";

import type { Notice, Replacement, UploadRow } from "./upload-rows";

export const UPLOADS_KEY = "analyses.uploads";

export interface PanelChoice {
  expanded: boolean;
  onUploads: boolean;
}

export interface AddOutcome {
  added: number;
  overflow: number;
}

export interface UploadsData {
  rows: readonly UploadRow[];
  visible: boolean;
  choice: PanelChoice | null;
  notices: readonly Notice[];
  denied: AppError | null;
}

export interface UploadsActions {
  add(files: readonly File[], replaces?: Replacement): AddOutcome;
  upload(): void;
  replace(file: File, replaces: Replacement): void;
  stop(key: string): void;
  retry(key: string): void;
  remove(key: string): void;
  clearFinished(): void;
  dropWaiting(): void;
  follow(fileId: string): Promise<void>;
  followAll(): void;
  close(): void;
  show(onUploads: boolean): void;
  choose(choice: PanelChoice): void;
  reset(): void;
}

export type UploadsState = UploadsData & UploadsActions;

export type UploadsStore = StoreApi<UploadsState>;

export const NO_UPLOADS: UploadsData = {
  rows: [],
  visible: false,
  choice: null,
  notices: [],
  denied: null,
};
// The uploads store's shape (E3, O11 §5): its rows, O11's visibility and form, the notices and a refusal, and its actions.
