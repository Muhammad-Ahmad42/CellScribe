import { onMockControlsChanged, problemFixtures } from "@/lib/mock";
import type { WriteOptions } from "@/lib/store";
import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type { Verification } from "../lib/verification-types";
import { changeNow } from "../mocks/change-detail-mock";
import { verificationNow } from "../mocks/verification-mock";
import {
  failIf,
  failWith,
  mockCan,
  variantNow,
  VERIFICATION_SOURCE,
  verificationProblems,
  verificationRead,
} from "../mocks/verification-mock-read";
import {
  acceptAnswers,
  finishedRerun,
  onFinished,
  recordAcceptance,
  rerunAnswers,
  startRerun,
} from "../mocks/verification-mock-state";
import type { VerificationService } from "./verification-service";

const ME = { id: MEMBER.id, name: MEMBER.display_name };

const readNow = (id: string) => verificationNow(id, finishedRerun(id));

function checkWrite(
  fails: "verificationAcceptFails" | "verificationRerunFails",
) {
  failIf(fails);
  failIf("verificationRateLimited", problemFixtures.rateLimited);
  if (!mockCan("verifications.run")) failWith(verificationProblems.forbidden);
}

function acceptNow(id: string, options: WriteOptions): Verification {
  checkWrite("verificationAcceptFails");
  const current = readNow(id);
  const stale = options.ifMatch !== `"${current.version}"`;
  const conflict = variantNow() === "verificationAcceptConflict";
  if (conflict || stale || !current.allowed_actions.includes("accept")) {
    failWith(verificationProblems.contentChanged);
  }
  return acceptAnswers.run(options.idempotencyKey, id, () => {
    recordAcceptance(current, ME);
    return readNow(id);
  });
}

function rerunNow(changeId: string, options: WriteOptions) {
  checkWrite("verificationRerunFails");
  const change = changeNow(changeId);
  if (change.running || variantNow() === "verificationRerunRunning") {
    failWith(verificationProblems.running);
  }
  return rerunAnswers.run(options.idempotencyKey, changeId, () => {
    const latest = change.verifications[0]?.id ?? "";
    const jobId = startRerun(change.id, latest, (decidedAt, job) => ({
      ...readNow(latest),
      id: `019a8e20-1a2b-7c3d-8e4f-${job.padStart(12, "0")}`,
      decided_at: decidedAt,
      latest: true,
      accepted: null,
      allowed_actions: ["accept", "rerun"],
      withheld_actions: [],
      version: 1,
    }));
    return { change_id: change.id, job: { id: jobId } };
  });
}

export const verificationService: VerificationService = {
  getVerification: (workspaceId, id) =>
    verificationRead(workspaceId, () => readNow(id)),
  accept: (workspaceId, id, options) =>
    verificationRead(workspaceId, () => acceptNow(id, options)),
  rerun: (workspaceId, changeId, options) =>
    verificationRead(workspaceId, () => rerunNow(changeId, options)),
  subscribe(listener) {
    const stopControls = onMockControlsChanged(listener, VERIFICATION_SOURCE);
    const stopFinished = onFinished(listener);
    return () => {
      stopControls();
      stopFinished();
    };
  },
};
// The mock verdict service (D10 §6, §7): the verdict now, an acceptance checked against its version, and a rerun that finishes later.
