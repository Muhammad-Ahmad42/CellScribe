import type {
  ChangeDetail,
  ChangeVerdictState,
} from "../lib/verification-types";
import { allChanges } from "./changes-mock-read";
import { refOf } from "./verification-build";
import { CHANGES } from "./verification.fixtures";
import {
  failIf,
  failWith,
  variantNow,
  verificationProblems,
} from "./verification-mock-read";
import { acceptanceOf, rerunsOf } from "./verification-mock-state";
import type { VerificationVariant } from "./verification-variants";

const BY_VARIANT: Partial<Record<VerificationVariant, ChangeDetail>> = {
  changeWaiting: CHANGES.waiting,
  changeChecking: CHANGES.checking,
  changeFailed: CHANGES.failed,
  changeFailedNoRollback: { ...CHANGES.failed, rollback: null },
  changeNotEnoughData: CHANGES.notEnough,
  changeRerun: CHANGES.rerun,
};

const BY_STATE: Readonly<Record<ChangeVerdictState, ChangeDetail>> = {
  waiting_for_window: CHANGES.waiting,
  checking: CHANGES.checking,
  pass: CHANGES.passed,
  fail: CHANGES.failed,
  not_enough_data: CHANGES.notEnough,
};

const KNOWN: readonly ChangeDetail[] = Object.values(CHANGES);

export const RERUN_STEP = "Comparing the after window";

function fromList(changeId: string): ChangeDetail | null {
  const row = allChanges(false).find((each) => each.id === changeId);
  if (!row) return null;
  const { id, summary, ticket_ref, origin, email_id } = row;
  const shape = BY_STATE[row.verdict_state ?? "waiting_for_window"];
  return { ...shape, id, summary, ticket_ref, origin, email_id };
}

export function baseChange(changeId: string): ChangeDetail {
  failIf("changeNotFound", verificationProblems.notFound);
  const known =
    KNOWN.find((change) => change.id === changeId) ?? fromList(changeId);
  if (!known) return failWith(verificationProblems.notFound);
  const chosen = variantNow();
  return (chosen && BY_VARIANT[chosen]) || known;
}

function withAcceptance(change: ChangeDetail): ChangeDetail {
  const verifications = change.verifications.map((ref) => ({
    ...ref,
    accepted: acceptanceOf(ref.id)?.accepted ?? ref.accepted,
  }));
  const accepted = verifications[0]?.accepted ?? null;
  return { ...change, verifications, accepted };
}

export function changeNow(changeId: string): ChangeDetail {
  const change = structuredClone(baseChange(changeId));
  const reruns = rerunsOf(change.id);
  const done = reruns.flatMap((rerun) => (rerun.done ? [rerun.done] : []));
  const pending = reruns.find((rerun) => rerun.done === null);
  const latest = done[0];
  return withAcceptance({
    ...change,
    verdict_state: pending
      ? "checking"
      : (latest?.verdict ?? change.verdict_state),
    running: pending
      ? { job: { id: pending.jobId }, step: RERUN_STEP }
      : change.running,
    verifications: [...done.map(refOf), ...change.verifications],
  });
}
// Mock only: the change asked for (D10's own, or D9's row in its state's shape), the toolbar's variant, and this session's writes.
