import {
  createResourceStore,
  type ResourceStore,
  type WriteOutcome,
} from "@/lib/store";

import type { ChangeDetail, Verification } from "../lib/verification-types";
import { changeDetailService, verificationService } from "../services";

export type ChangeStore = ResourceStore<ChangeDetail>;
export type VerificationStore = ResourceStore<Verification>;

const versioned = (verification: Verification) => ({
  data: verification,
  version: `"${verification.version}"`,
});

export function createChangeStore(
  workspaceId: string,
  changeId: string,
): ChangeStore {
  return createResourceStore(
    async () => ({
      data: await changeDetailService.getChange(workspaceId, changeId),
    }),
    { isEmpty: () => false, invalidatedBy: changeDetailService.subscribe },
  );
}

export function createVerificationStore(
  workspaceId: string,
  verificationId: string,
): VerificationStore {
  return createResourceStore(
    async () =>
      versioned(
        await verificationService.getVerification(workspaceId, verificationId),
      ),
    { isEmpty: () => false, invalidatedBy: verificationService.subscribe },
  );
}

export function acceptVerdict(
  store: VerificationStore,
  workspaceId: string,
  verificationId: string,
): Promise<WriteOutcome<Verification>> {
  return store
    .getState()
    .write("accept", async (options) =>
      versioned(
        await verificationService.accept(workspaceId, verificationId, options),
      ),
    );
}

export function rerunVerdict(
  store: ChangeStore,
  workspaceId: string,
  changeId: string,
): Promise<WriteOutcome<ChangeDetail>> {
  return store.getState().write(
    "rerun",
    async (options) => {
      await verificationService.rerun(workspaceId, changeId, options);
      return null;
    },
    { version: null },
  );
}
// D10's stores (06 §6.3), keyed by change and by verdict: the change, a verdict with its version, an acceptance and a rerun.
