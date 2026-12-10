import type { ReadSource } from "@/lib/reads";
import {
  createResourceStore,
  type ResourceStore,
  type WriteOptions,
} from "@/lib/store";

import type {
  AgentSettings,
  AgentSettingsUpdate,
} from "../schemas/agent-settings-schema";
import type { FileRules, FileRulesUpdate } from "../schemas/file-rules-schema";
import { agentSettingsService, fileRulesService } from "../services";
import type {
  SettingsReadOptions,
  Versioned,
} from "../services/agent-settings-service";

type Read<T> = (
  workspaceId: string,
  options: SettingsReadOptions,
) => Promise<Versioned<T>>;

const EVENTS = ["reset"] as const;

export function versionedSource<T>(
  name: string,
  workspaceId: string,
  read: Read<T>,
  subscribe?: (listener: () => void) => () => void,
): ReadSource<T> {
  return {
    key: `email-agent.${name}:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<T>(
        async ({ signal }) => read(workspaceId, { signal }),
        { isEmpty: () => false, invalidatedBy: subscribe },
      ),
  };
}

export const agentSettingsSource = (workspaceId: string) =>
  versionedSource(
    "agent-settings",
    workspaceId,
    agentSettingsService.get,
    agentSettingsService.subscribe,
  );

export const fileRulesSource = (workspaceId: string) =>
  versionedSource(
    "file-rules",
    workspaceId,
    fileRulesService.get,
    fileRulesService.subscribe,
  );

export function saveAgentSettings(
  store: ResourceStore<AgentSettings>,
  workspaceId: string,
  body: AgentSettingsUpdate,
) {
  return store
    .getState()
    .write(
      "save",
      (options: WriteOptions) =>
        agentSettingsService.update(workspaceId, body, options),
      { body },
    );
}

export function saveFileRules(
  store: ResourceStore<FileRules>,
  workspaceId: string,
  body: FileRulesUpdate,
) {
  return store
    .getState()
    .write(
      "save",
      (options: WriteOptions) =>
        fileRulesService.replace(workspaceId, body, options),
      { body },
    );
}
// J10's Agent tab and attachment rules stores: each read with its ETag, refetched on reset, and saved keyed by body with If-Match.
