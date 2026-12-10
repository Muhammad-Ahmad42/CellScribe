import { now } from "@/lib/clock";
import { subscribeMockControls } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  Verification,
  VerificationRerunAccepted,
} from "../lib/verification-types";

export const RERUN_MS = 2500;

type Rerun = { jobId: string; replaces: string; done: Verification | null };

const accepted = new Map<string, Pick<Verification, "accepted" | "version">>();
const reruns = new Map<string, Rerun[]>();
const listeners = new Set<() => void>();
let jobs = 3200;

export const acceptAnswers = createMockIdempotency<Verification>();
export const rerunAnswers = createMockIdempotency<VerificationRerunAccepted>();

function reset() {
  accepted.clear();
  reruns.clear();
  acceptAnswers.reset();
  rerunAnswers.reset();
}

subscribeMockControls(reset);

export function onFinished(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const acceptanceOf = (verificationId: string) =>
  accepted.get(verificationId) ?? null;

export function recordAcceptance(
  verification: Verification,
  by: { id: string; name: string },
) {
  const at = new Date(now()).toISOString();
  const version = verification.version + 1;
  accepted.set(verification.id, { accepted: { by, at }, version });
}

export const rerunsOf = (changeId: string): readonly Rerun[] =>
  reruns.get(changeId) ?? [];

export const pendingRerun = (changeId: string) =>
  rerunsOf(changeId).find((rerun) => rerun.done === null) ?? null;

const allReruns = () => [...reruns.values()].flat();

export const finishedRerun = (verificationId: string) =>
  allReruns().find((rerun) => rerun.done?.id === verificationId)?.done ?? null;

export const replacedBy = (verificationId: string) =>
  allReruns().find((rerun) => rerun.replaces === verificationId && rerun.done)
    ?.done ?? null;

export function startRerun(
  changeId: string,
  replaces: string,
  finish: (decidedAt: string, jobId: string) => Verification,
): string {
  jobs += 1;
  const jobId = String(jobs);
  const rerun: Rerun = { jobId, replaces, done: null };
  reruns.set(changeId, [rerun, ...rerunsOf(changeId)]);
  setTimeout(() => {
    if (!rerunsOf(changeId).includes(rerun)) return;
    rerun.done = finish(new Date(now()).toISOString(), jobId);
    for (const listener of listeners) listener();
  }, RERUN_MS);
  return jobId;
}
// Mock only: what D10's writes changed (acceptances and reruns), a rerun that finishes after a pause, and a reset when the toolbar changes.
