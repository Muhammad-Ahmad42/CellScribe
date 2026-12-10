import { onMockControlsChanged } from "@/lib/mock";

import { faultSignaturesFixtures } from "../mocks/fault-signatures.fixtures";
import { rank } from "../mocks/fault-signatures-mock";
import type { SignaturePage } from "../lib/fault-signature-types";
import { failIf, failWith, read, variant } from "../mocks/mock-reads";
import { issuesForSignature } from "../mocks/signature-issues.fixtures";
import { worklistProblems } from "../mocks/worklist-problems";
import type { FaultSignaturesService } from "./fault-signatures-service";

const known = (signatureId: string) =>
  faultSignaturesFixtures.faultSignaturesSample.data.some(
    (rule) => rule.id === signatureId,
  );

export const faultSignaturesService: FaultSignaturesService = {
  listSignatures: (workspaceId, query) => {
    const { faultSignaturesSample: sample, ...forms } = faultSignaturesFixtures;
    const shown = (): SignaturePage =>
      variant() === "signaturesNoPower"
        ? { ...sample, data: sample.data.filter((r) => r.family !== "power") }
        : sample;
    return read(workspaceId, () => rank(shown(), query), {
      empty: rank(forms.faultSignaturesEmpty, query),
      partial: rank(forms.faultSignaturesPartial, query),
      stale: rank(forms.faultSignaturesStale, query),
    });
  },
  listIssues: (workspaceId, signatureId, query) =>
    read(workspaceId, () => {
      failIf("signatureIssuesFail");
      if (!known(signatureId)) failWith(worklistProblems.notFound);
      return issuesForSignature(signatureId, query);
    }),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock fault signatures service: the rules as the scenario shapes them, and the issues a rule raised, failing on demand.
