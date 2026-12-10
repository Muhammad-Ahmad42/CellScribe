const present = new Set<string>();
const listeners = new Set<() => void>();

export function markUploads(workspaceId: string) {
  if (present.has(workspaceId)) return;
  present.add(workspaceId);
  for (const listener of [...listeners]) listener();
}

export const hasUploads = (workspaceId: string) => present.has(workspaceId);

export function subscribeUploads(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
// Whether a workspace's uploads store exists in this tab: the light signal O11's slot waits for before it loads the host (B77).
