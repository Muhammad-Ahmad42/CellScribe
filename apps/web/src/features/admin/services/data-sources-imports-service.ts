import type {
  TopologyImportAccepted,
  TopologyImportPage,
  TopologyRejectPage,
} from "../schemas/data-sources-import-schema";

export interface SiteUploadOptions {
  idempotencyKey: string;
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
}

export interface DataSourcesImportsService {
  latest(
    workspaceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<TopologyImportPage>;
  upload(
    workspaceId: string,
    file: File,
    options: SiteUploadOptions,
  ): Promise<TopologyImportAccepted>;
  rejects(
    workspaceId: string,
    importId: string,
    cursor: string | null,
  ): Promise<TopologyRejectPage>;
}
// J7's site list service (J7 §6, §7): the last import with the totals, one file sent with its key and progress, and its rejected rows.
