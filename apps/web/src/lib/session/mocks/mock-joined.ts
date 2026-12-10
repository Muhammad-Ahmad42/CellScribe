import type { MockWorkspace } from "./mock-directory";

let joined: readonly MockWorkspace[] = [];

export function joinMockWorkspace(workspace: MockWorkspace): void {
  if (joined.some(({ id }) => id === workspace.id)) return;
  joined = [...joined, workspace];
}

export function mockJoinedWorkspaces(): readonly MockWorkspace[] {
  return joined;
}

export function resetMockJoined(): void {
  joined = [];
}
// Mock only: the workspaces an organisation admin made themselves admin of on I1 (I1 §6.2), listed by /v1/me afterwards.
