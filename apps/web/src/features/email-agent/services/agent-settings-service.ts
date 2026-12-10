import type { WriteOptions } from "@/lib/store";

import type {
  AgentSettings,
  AgentSettingsUpdate,
} from "../schemas/agent-settings-schema";

export interface Versioned<T> {
  data: T;
  version: string | null;
}

export interface SettingsReadOptions {
  signal?: AbortSignal;
}

export interface AgentSettingsService {
  get(
    workspaceId: string,
    options?: SettingsReadOptions,
  ): Promise<Versioned<AgentSettings>>;
  update(
    workspaceId: string,
    body: AgentSettingsUpdate,
    options: WriteOptions,
  ): Promise<Versioned<AgentSettings>>;
  subscribe?(listener: () => void): () => void;
}
// The agent settings service (J10 §6): GET the Agent tab with its ETag, and PATCH its changed fields with If-Match and a key.
