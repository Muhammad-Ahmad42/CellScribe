import type { SessionConfig } from "./session-config";
import { challengeOf, randomToken } from "./session-crypto";
import { recordFromTokens, type SessionRecord } from "./session-record";

export type Fetcher = typeof fetch;

export interface Trip {
  state: string;
  verifier: string;
  returnTo: string;
}

const endpoint = (config: SessionConfig, name: string) =>
  `${config.issuer}/protocol/openid-connect/${name}`;

export const callbackUrl = (config: SessionConfig) =>
  `${config.publicUrl}/auth/callback`;

export function safeReturn(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value.includes("\\") ? "/" : value;
}

export function newTrip(returnTo: string | null): Trip {
  return {
    state: randomToken(),
    verifier: randomToken(48),
    returnTo: safeReturn(returnTo),
  };
}

export async function authorizeUrl(
  config: SessionConfig,
  trip: Trip,
  hint: string | null,
): Promise<string> {
  const query = new URLSearchParams({
    client_id: config.clientId,
    response_type: "code",
    scope: "openid email profile",
    redirect_uri: callbackUrl(config),
    state: trip.state,
    code_challenge: await challengeOf(trip.verifier),
    code_challenge_method: "S256",
  });
  if (hint) query.set("login_hint", hint);
  return `${endpoint(config, "auth")}?${query}`;
}

async function tokenCall(
  fetcher: Fetcher,
  config: SessionConfig,
  form: Record<string, string>,
  before: SessionRecord | null,
): Promise<SessionRecord | null> {
  try {
    const answer = await fetcher(endpoint(config, "token"), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        ...form,
      }),
      cache: "no-store",
    });
    if (!answer.ok) return null;
    return recordFromTokens(await answer.json(), Date.now(), before);
  } catch {
    return null;
  }
}

export const exchangeCode = (
  fetcher: Fetcher,
  config: SessionConfig,
  code: string,
  trip: Trip,
) =>
  tokenCall(
    fetcher,
    config,
    {
      grant_type: "authorization_code",
      code,
      redirect_uri: callbackUrl(config),
      code_verifier: trip.verifier,
    },
    null,
  );

export const refreshTokens = (
  fetcher: Fetcher,
  config: SessionConfig,
  record: SessionRecord,
) =>
  tokenCall(
    fetcher,
    config,
    { grant_type: "refresh_token", refresh_token: record.refreshToken },
    record,
  );

export async function endIdentitySession(
  fetcher: Fetcher,
  config: SessionConfig,
  record: SessionRecord,
): Promise<void> {
  try {
    await fetcher(endpoint(config, "logout"), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: record.refreshToken,
      }),
      cache: "no-store",
    });
  } catch {
    return;
  }
}
// Keycloak's code flow with PKCE: the sign-in address, the code and refresh exchanges, and the logout.
