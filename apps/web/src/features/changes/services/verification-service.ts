import type { WriteOptions } from "@/lib/store";

import type {
  Verification,
  VerificationRerunAccepted,
} from "../lib/verification-types";

export interface VerificationService {
  getVerification(
    workspaceId: string,
    verificationId: string,
  ): Promise<Verification>;
  accept(
    workspaceId: string,
    verificationId: string,
    options: WriteOptions,
  ): Promise<Verification>;
  rerun(
    workspaceId: string,
    changeId: string,
    options: WriteOptions,
  ): Promise<VerificationRerunAccepted>;
  subscribe?(listener: () => void): () => void;
}
// D10's verdict service (D10 §6, §7): read a verification, accept it with If-Match, and run the comparison again (202).
