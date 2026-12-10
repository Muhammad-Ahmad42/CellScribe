export const SIGN_IN_RESULTS = [
  "signed_in",
  "wrong_credentials",
  "email_not_verified",
  "disabled",
  "locked",
] as const;

export type SignInResult = (typeof SIGN_IN_RESULTS)[number];

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignInAnswer {
  result: SignInResult;
  reference: string | null;
}

export interface SignInService {
  signIn(credentials: SignInCredentials): Promise<SignInAnswer>;
  signInWithCompany(): Promise<SignInAnswer>;
}
// The sign-in service (A1 §6, 06 §5): a work email and password, or the company account (V1), answered with one result and a reference.
