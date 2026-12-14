import { z } from "zod";

export const fieldConfigSchema = z.object({
  server_name: z.string().min(1),
  issuer: z.url(),
  client_id: z.string().min(1),
  min_app_version: z.string().regex(/^\d+\.\d+\.\d+$/),
});

export type FieldConfig = z.infer<typeof fieldConfigSchema>;

export type ServerProblem = "empty" | "notHttps" | "invalid";

export function normaliseServer(
  typed: string,
): { address: string } | { problem: ServerProblem } {
  const trimmed = typed.trim().replace(/\/+$/, "");
  if (!trimmed) return { problem: "empty" };
  if (/^http:\/\//i.test(trimmed)) return { problem: "notHttps" };
  const address = /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(address);
    return url.hostname.includes(".")
      ? { address: url.origin }
      : { problem: "invalid" };
  } catch {
    return { problem: "invalid" };
  }
}

export function hostOf(address: string): string {
  return address.replace(/^https:\/\//i, "");
}
// The public field settings (GET /v1/public/field-config) and the typed server address, trimmed and held to https.
