import type { LiveEvent } from "@/lib/realtime";

const progress = (id: string, version: string): LiveEvent => ({
  type: "job.progress",
  resource_type: "job",
  resource_id: id,
  version,
});

export const jobEventsFixtures = {
  morningQueue: [progress("1842", "2"), progress("1850", "2")],
} satisfies Record<string, readonly LiveEvent[]>;
// F4's live events (F4 §6): the morning queue's jobs moving on, each a job.progress that names the job and never carries content.
