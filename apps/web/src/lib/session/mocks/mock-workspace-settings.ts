import type { MockWorkspace } from "./mock-directory";

type HeldWorkspace = Partial<Pick<MockWorkspace, "name" | "time_zone">>;

const held = new Map<string, HeldWorkspace>();

export function withMockWorkspaceSettings(
  workspace: MockWorkspace,
): MockWorkspace {
  const saved = held.get(workspace.id);
  return saved ? { ...workspace, ...saved } : workspace;
}

export function setMockWorkspaceSettings(
  workspaceId: string,
  saved: HeldWorkspace,
): void {
  held.set(workspaceId, { ...held.get(workspaceId), ...saved });
}

export function resetMockWorkspaceSettings(): void {
  held.clear();
}
// Mock only: the name and zone J6 saved for a workspace, so /v1/me answers with them and the top bar follows the save.
