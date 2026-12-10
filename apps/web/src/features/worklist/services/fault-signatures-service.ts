import type {
  SignatureIssuePage,
  SignatureIssueQuery,
  SignaturePage,
  SignatureQuery,
} from "../lib/fault-signature-types";

export interface FaultSignaturesService {
  listSignatures(
    workspaceId: string,
    query: SignatureQuery,
  ): Promise<SignaturePage>;
  listIssues(
    workspaceId: string,
    signatureId: string,
    query: SignatureIssueQuery,
  ): Promise<SignatureIssuePage>;
  subscribe?(listener: () => void): () => void;
}
// The fault signatures service (D7): the rules with their counts, and the issues one rule raised.
