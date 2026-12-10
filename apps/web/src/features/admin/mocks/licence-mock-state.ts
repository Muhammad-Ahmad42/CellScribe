import { problemFixtures } from "@/lib/mock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type { LicenceRead } from "../schemas/licence-schema";
import { licenceFixtures, licenceRejections } from "./licence.fixtures";

export const LICENCE_SOURCE = "admin";

const FIXTURE_OF: Record<string, keyof typeof licenceFixtures> = {
  licenceExpiring: "licenceExpiring",
  licenceGrace: "licenceGrace",
  licenceReadOnly: "licenceReadOnly",
  licenceNoLimits: "licenceNoLimits",
  licenceNone: "licenceNone",
};

const REFUSED = {
  licenceMalformed: licenceRejections.malformed,
  licenceBadSignature: licenceRejections["signature-invalid"],
  licenceOtherOrganisation: licenceRejections["wrong-organisation"],
} as const;

const BY_NAME = [
  ["malformed", licenceRejections.malformed],
  ["bad-signature", licenceRejections["signature-invalid"]],
  ["other-organisation", licenceRejections["wrong-organisation"]],
  ["older", licenceRejections.older],
] as const;

const idempotency = createMockIdempotency<LicenceRead>();
const held = { installed: null as LicenceRead | null };

const withheld = {
  action: "upload",
  code: "missing_capability" as const,
  reason: "Ask an organisation admin.",
  required_roles: ["Organisation admin"],
};

function base(): LicenceRead {
  if (held.installed) return structuredClone(held.installed);
  const variant = variantFor(LICENCE_SOURCE) ?? "";
  const empty = scenarioFor(LICENCE_SOURCE) === "empty";
  const name = empty ? "licenceNone" : (FIXTURE_OF[variant] ?? "licenceValid");
  return structuredClone(licenceFixtures[name]);
}

export function mockLicence(): LicenceRead {
  const current = base();
  if (variantFor(LICENCE_SOURCE) !== "licenceNoManage") return current;
  return { ...current, allowed_actions: [], withheld_actions: [withheld] };
}

function refusalFor(name: string) {
  const variant = variantFor(LICENCE_SOURCE) ?? "";
  if (variant in REFUSED) return REFUSED[variant as keyof typeof REFUSED];
  return BY_NAME.find(([part]) => name.includes(part))?.[1] ?? null;
}

function guard(name: string): void {
  const variant = variantFor(LICENCE_SOURCE);
  if (variant === "licenceNoManage") throw problemFixtures.forbidden;
  if (variant === "licenceInstallFails") throw problemFixtures.unavailable;
  if (variant === "licenceRateLimited") throw problemFixtures.rateLimited;
  const refusal = refusalFor(name);
  if (refusal) throw structuredClone(refusal);
}

export function installMockLicence(file: File, key: string): LicenceRead {
  const request = { name: file.name, size: file.size };
  return idempotency.run(key, request, () => {
    guard(file.name);
    held.installed = structuredClone(licenceFixtures.licenceUploaded);
    return structuredClone(held.installed);
  });
}

export function resetMockLicence(): void {
  idempotency.reset();
  held.installed = null;
}
// Mock only: the licence in force in memory, an install by the file's name, the forced refusals and failures, and the withheld upload.
