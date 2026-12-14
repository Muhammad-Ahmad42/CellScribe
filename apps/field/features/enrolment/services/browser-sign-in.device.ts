import * as AuthSession from "expo-auth-session";

import { APP_SCHEME } from "@/lib/config/app-config";

import { personNameFrom } from "../lib/id-token";
import type { BrowserOutcome } from "../schemas/enrolment";
import type { FieldConfig } from "../schemas/field-config";

export const REDIRECT_PATH = "auth/callback";

export const redirectUri = () =>
  AuthSession.makeRedirectUri({ scheme: APP_SCHEME, path: REDIRECT_PATH });

type Discovery = AuthSession.DiscoveryDocument;

function errorCode(error: unknown, fallback: string): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^[a-z_]+$/.test(code) ? code : fallback;
}

async function exchange(
  request: AuthSession.AuthRequest,
  code: string,
  discovery: Discovery,
): Promise<BrowserOutcome> {
  try {
    const tokens = await AuthSession.exchangeCodeAsync(
      {
        clientId: request.clientId,
        code,
        redirectUri: request.redirectUri,
        extraParams: { code_verifier: request.codeVerifier ?? "" },
      },
      discovery,
    );
    return {
      kind: "success",
      name: personNameFrom(tokens.idToken),
      accessToken: tokens.accessToken,
    };
  } catch (error) {
    return { kind: "error", code: errorCode(error, "server_error") };
  }
}

async function prompt(
  request: AuthSession.AuthRequest,
  discovery: Discovery,
): Promise<AuthSession.AuthSessionResult | null> {
  try {
    return await request.promptAsync(discovery);
  } catch {
    return null;
  }
}

export async function signInWithBrowser(
  config: FieldConfig,
): Promise<BrowserOutcome> {
  const discovery = await AuthSession.fetchDiscoveryAsync(config.issuer);
  const request = new AuthSession.AuthRequest({
    clientId: config.client_id,
    redirectUri: redirectUri(),
    scopes: ["openid", "profile"],
    usePKCE: true,
    prompt: AuthSession.Prompt.Login,
    extraParams: { max_age: "0" },
  });
  const result = await prompt(request, discovery);
  if (!result) return { kind: "error", code: "no_browser" };
  if (result.type === "error")
    return {
      kind: "error",
      code: result.params.error ?? errorCode(result.error, "server_error"),
    };
  if (result.type !== "success" || !result.params.code)
    return { kind: "cancel" };
  return exchange(request, result.params.code, discovery);
}
// The system-browser sign-in with expo-auth-session: Keycloak's code flow with PKCE S256, prompt=login and max_age=0, then the exchange.
