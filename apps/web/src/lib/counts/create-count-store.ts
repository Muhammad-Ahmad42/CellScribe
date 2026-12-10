import type { Count } from "@/lib/counts/count-schema";
import {
  createResourceStore,
  type ResourceStore,
  type Subscribe,
} from "@/lib/store";

export function createCountStore(
  read: () => Promise<Count>,
  invalidatedBy?: Subscribe,
): ResourceStore<Count> {
  return createResourceStore<Count>(async () => ({ data: await read() }), {
    isEmpty: (data) => data.count === 0,
    invalidatedBy,
  });
}
// The store both counts use: one read, empty at 0, kept data on a failed refresh, reloaded when the mock controls change.
