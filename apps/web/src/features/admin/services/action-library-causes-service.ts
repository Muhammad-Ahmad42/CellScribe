import type { CauseFamilyPage } from "../schemas/library-action-schema";

export interface ActionLibraryCausesService {
  list(
    workspaceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<CauseFamilyPage>;
}
// J13's own read of the workspace's cause list (J13 §6): the families with their causes, for the chips, cards and the Cause select.
