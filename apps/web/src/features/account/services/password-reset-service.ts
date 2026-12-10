export type ResetLink =
  { state: "valid"; email: string } | { state: "expired" };

export interface PasswordReset {
  token: string;
  password: string;
}

export interface PasswordResetService {
  request(email: string): Promise<void>;
  checkLink(token: string): Promise<ResetLink>;
  reset(change: PasswordReset): Promise<void>;
}
// The password reset service (A4 §6, A5 §6): ask for a link, check one, save a new password; Keycloak's reset-credentials flow later (P2).
