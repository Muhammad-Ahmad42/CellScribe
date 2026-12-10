import { jobsService } from "../services";
import type { JobListStore } from "./jobs-store";

export function retryJob(store: JobListStore, workspaceId: string, id: string) {
  return store.getState().write(`retry:${id}`, async (options) => {
    await jobsService.retryJob(workspaceId, id, options);
    return null;
  });
}
// F4's one write (F4 §7): a retry with one Idempotency-Key per press, kept until it settles; the list is read again after it.
