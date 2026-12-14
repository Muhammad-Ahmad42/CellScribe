import { z } from "zod";

import { fromBase64Url } from "./base64url";

const claimsSchema = z.object({
  name: z.string().min(1).optional(),
  preferred_username: z.string().min(1).optional(),
});

export function personNameFrom(idToken: string | undefined): string {
  const payload = idToken?.split(".")[1];
  if (!payload) return "";
  try {
    const claims = claimsSchema.safeParse(JSON.parse(fromBase64Url(payload)));
    if (!claims.success) return "";
    return claims.data.name ?? claims.data.preferred_username ?? "";
  } catch {
    return "";
  }
}
// Reads the signed-in name from the ID token's claims for "Signed in as"; the API, not the phone, checks the tokens.
