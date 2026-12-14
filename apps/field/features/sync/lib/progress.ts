import type { UploadProgress } from "@/lib/sync/queue-schema";

const STEPS = [
  "w-0",
  "w-1/12",
  "w-2/12",
  "w-3/12",
  "w-4/12",
  "w-5/12",
  "w-6/12",
  "w-7/12",
  "w-8/12",
  "w-9/12",
  "w-10/12",
  "w-11/12",
  "w-full",
] as const;

export type ProgressPhase = {
  kind: "samples" | "results";
  sent: number;
  total: number;
};

export function progressPhase(progress: UploadProgress): ProgressPhase {
  if (progress.samples_sent < progress.samples_total) {
    return {
      kind: "samples",
      sent: progress.samples_sent,
      total: progress.samples_total,
    };
  }
  return {
    kind: "results",
    sent: progress.results_sent,
    total: progress.results_total,
  };
}

export function fillClass(sent: number, total: number): string {
  if (total <= 0) return STEPS[0];
  const step = Math.round((Math.min(sent, total) / total) * (STEPS.length - 1));
  return STEPS[step] ?? STEPS[0];
}
// Upload progress for K8: which phase is moving, samples then results, and the fill width in twelfths as token classes.
