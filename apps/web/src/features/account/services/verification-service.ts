export interface VerificationStatus {
  email: string;
  sentAt: number;
  returnTo: string | null;
}

export type LinkResult =
  | {
      result: "confirmed";
      email: string;
      waiting: boolean;
      returnTo: string | null;
    }
  | { result: "cannot_use" };

export interface VerificationSent {
  email: string;
  sentAt: number;
}

export interface VerificationService {
  status(): Promise<VerificationStatus | null>;
  confirm(token: string): Promise<LinkResult>;
  resend(): Promise<VerificationSent>;
}
// The email verification service (A3 §6): the address that waits, a link checked, and a new link sent; Keycloak's own step later (P2).
