import type { SignInCredentials, SignInService } from "./sign-in-service";

export const SIGN_IN_PATH = "/auth/sign-in";

export function signInAddress(search: string, email: string | null): string {
  const query = new URLSearchParams();
  const returnTo = new URLSearchParams(search).get("returnTo");
  if (returnTo) query.set("returnTo", returnTo);
  if (email) query.set("hint", email);
  const text = query.toString();
  return text ? `${SIGN_IN_PATH}?${text}` : SIGN_IN_PATH;
}

function handOver(email: string | null): Promise<never> {
  window.location.assign(signInAddress(window.location.search, email));
  return new Promise<never>(() => undefined);
}

export const signInService: SignInService = {
  signIn: (credentials: SignInCredentials) => handOver(credentials.email),
  signInWithCompany: () => handOver(null),
};
// The live sign-in: the person is sent to Keycloak's own page through /auth/sign-in, which starts the code flow with PKCE (ADR 0005 §1).
