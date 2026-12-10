import type { CauseFamilyPage } from "../lib/worklist-types";

export interface CausesService {
  listCauses(workspaceId: string): Promise<CauseFamilyPage>;
}
// The causes service (O8): the workspace's cause list by family, for "Another cause".
