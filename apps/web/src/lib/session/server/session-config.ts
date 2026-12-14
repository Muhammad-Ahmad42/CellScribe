import * as z from "@/lib/zod";

const filled = z.string().check(z.minLength(1));

const schema = z.object({
  CELLSCRIBE_API_URL: filled,
  CELLSCRIBE_OIDC_ISSUER: filled,
  CELLSCRIBE_OIDC_CLIENT_ID: z._default(filled, "cellscribe-web"),
  CELLSCRIBE_OIDC_CLIENT_SECRET: filled,
  CELLSCRIBE_SESSION_SECRET: z.string().check(z.minLength(32)),
  CELLSCRIBE_PUBLIC_URL: filled,
});

export interface SessionConfig {
  apiUrl: string;
  issuer: string;
  clientId: string;
  clientSecret: string;
  secret: string;
  publicUrl: string;
}

const trimmed = (value: string) => value.replace(/\/+$/, "");

export function readSessionConfig(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): SessionConfig | null {
  const parsed = schema.safeParse(environment);
  if (!parsed.success) return null;
  const env = parsed.data;
  return {
    apiUrl: trimmed(env.CELLSCRIBE_API_URL),
    issuer: trimmed(env.CELLSCRIBE_OIDC_ISSUER),
    clientId: env.CELLSCRIBE_OIDC_CLIENT_ID,
    clientSecret: env.CELLSCRIBE_OIDC_CLIENT_SECRET,
    secret: env.CELLSCRIBE_SESSION_SECRET,
    publicUrl: trimmed(env.CELLSCRIBE_PUBLIC_URL),
  };
}
// The server-only settings of the live session: the API, the identity provider, the client, the cookie secret and the public address.
