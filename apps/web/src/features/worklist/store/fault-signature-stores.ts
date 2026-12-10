import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  SignatureFamily,
  SignatureIssuePage,
  SignaturePage,
  SignatureSort,
} from "../lib/fault-signature-types";
import { faultSignaturesService } from "../services";

export const SIGNATURES_LIMIT = 200;
export const SIGNATURE_ISSUES_LIMIT = 10;
export const DEFAULT_SORT: SignatureSort = "-fired_cells_today";

export type SignaturesView = {
  family: SignatureFamily | null;
  sort: SignatureSort;
};

const missingOf = (page: SignaturePage) =>
  page.data.filter((rule) => rule.counts_missing).map((rule) => rule.name);

export function createSignaturesStore(
  workspaceId: string,
  view: SignaturesView,
): ResourceStore<SignaturePage> {
  return createResourceStore(
    async () => {
      const data = await faultSignaturesService.listSignatures(workspaceId, {
        ...view,
        limit: SIGNATURES_LIMIT,
      });
      const missing = missingOf(data);
      return {
        data,
        stale: data.stale && {
          lastArrivedAt: data.stale.last_file_at,
          expectedBy: null,
        },
        partial: missing.length > 0 ? { missing } : null,
      };
    },
    {
      isEmpty: (page) => page.data.length === 0,
      invalidatedBy: faultSignaturesService.subscribe,
    },
  );
}

export function createSignatureIssuesStore(
  workspaceId: string,
  signatureId: string,
): ResourceStore<SignatureIssuePage> {
  return createResourceStore(
    async () => ({
      data: await faultSignaturesService.listIssues(workspaceId, signatureId, {
        limit: SIGNATURE_ISSUES_LIMIT,
      }),
    }),
    {
      isEmpty: (page) => page.data.length === 0,
      invalidatedBy: faultSignaturesService.subscribe,
    },
  );
}
// The fault signatures' stores (D7): the rules for one family and sort with their stale and partial marks, and one rule's 10 latest issues.
