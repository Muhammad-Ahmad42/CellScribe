import type { LoadStatus } from "@/lib/store";

export interface Refreshable {
  getState: () => {
    resource: { status: LoadStatus };
    refresh: () => Promise<void>;
  };
}

export function refreshIfOpen(store: Refreshable) {
  const state = store.getState();
  if (state.resource.status !== "idle") void state.refresh();
}
// Refreshes an approvals store that something on the page has opened, and leaves one nobody reads alone.
