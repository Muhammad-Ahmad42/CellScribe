import { startRefusal } from "@/config/data-source";

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const refusal = startRefusal(process.env);
  if (refusal) throw new Error(refusal);
}
// Runs once at server start: a mock build refuses to start when a real API address or an OIDC secret is configured (06 §7).
