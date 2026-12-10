import type { WriteOptions } from "@/lib/store";

import type { FileRules, FileRulesUpdate } from "../schemas/file-rules-schema";
import type { SettingsReadOptions, Versioned } from "./agent-settings-service";

export interface FileRulesService {
  get(
    workspaceId: string,
    options?: SettingsReadOptions,
  ): Promise<Versioned<FileRules>>;
  replace(
    workspaceId: string,
    body: FileRulesUpdate,
    options: WriteOptions,
  ): Promise<Versioned<FileRules>>;
  subscribe?(listener: () => void): () => void;
}
// The file rules service (J10 §6): GET the attachment rules with their ETag, and PUT every row with If-Match and a key.
