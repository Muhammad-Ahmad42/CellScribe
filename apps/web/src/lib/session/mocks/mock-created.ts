import type { MockWorkspace } from "./mock-directory";

export interface MockCreated {
  workspace: MockWorkspace;
  mailbox: string;
}

let created: readonly MockCreated[] = [];
const listeners = new Set<() => void>();

function keep(next: readonly MockCreated[]) {
  created = next;
  for (const listener of listeners) listener();
}

export function addMockWorkspace(
  input: Omit<MockWorkspace, "id">,
  mailbox: string,
): MockWorkspace {
  const serial = String(created.length + 1).padStart(12, "0");
  const workspace = { ...input, id: `019a6f50-0000-7000-8000-${serial}` };
  keep([...created, { workspace, mailbox }]);
  return workspace;
}

export function mockCreatedWorkspaces(): readonly MockWorkspace[] {
  return created.map(({ workspace }) => workspace);
}

export function mockCreatedMailbox(workspaceId: string): string | null {
  const found = created.find(({ workspace }) => workspace.id === workspaceId);
  return found?.mailbox ?? null;
}

export function mockCreated(): readonly MockCreated[] {
  return created;
}

export function restoreMockCreated(stored: readonly MockCreated[]): void {
  created = stored;
}

export function resetMockCreated(): void {
  keep([]);
}

export function onMockCreatedChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
// Mock only: the workspaces B3 created, with their mailboxes, listed by /v1/me afterwards (B3 §7); dev/ keeps them over a full load.
