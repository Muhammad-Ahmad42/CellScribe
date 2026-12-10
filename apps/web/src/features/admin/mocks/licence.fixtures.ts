import { appError } from "@/lib/errors/as-app-error";

import type { Licence, LicenceRead } from "../schemas/licence-schema";

const TRACE = "9a3c5e7f1b2d4a6c8e0f2b4d6a8c1e3f";

const valid: Licence = {
  licensed_to: "Sample Telecom",
  state: "valid",
  expires_at: "2027-06-30T00:00:00Z",
  read_only_from: null,
  limits: { cells: 5000, workspaces: 10 },
  grace_days: 30,
  key_id: "key-2026-01",
  features: [
    { id: "ask", label: "Ask CellScribe" },
    { id: "knowledge_base", label: "Knowledge base" },
    { id: "single_sign_on", label: "Single sign-on" },
    { id: "field", label: "Field app" },
  ],
};

const read = (licence: Licence | null): LicenceRead => ({
  licence,
  allowed_actions: ["upload"],
  withheld_actions: [],
});

const problem = (type: string, title: string) =>
  appError("validation", { status: 422, type, title, traceId: TRACE });

export const licenceFixtures = {
  licenceValid: read(valid),
  licenceExpiring: read({
    ...valid,
    state: "expiring",
    expires_at: "2026-12-10T00:00:00Z",
  }),
  licenceGrace: read({
    ...valid,
    state: "grace",
    expires_at: "2026-11-05T00:00:00Z",
    read_only_from: "2026-12-05T00:00:00Z",
  }),
  licenceReadOnly: read({
    ...valid,
    state: "read_only",
    expires_at: "2026-10-15T00:00:00Z",
    read_only_from: "2026-11-14T00:00:00Z",
  }),
  licenceNoLimits: read({
    ...valid,
    limits: { cells: null, workspaces: null },
  }),
  licenceNone: read(null),
  licenceUploaded: read({ ...valid, expires_at: "2028-06-30T00:00:00Z" }),
} satisfies Record<string, LicenceRead>;

export const licenceRejections = {
  malformed: problem("/problems/licence-malformed", "Not a licence file"),
  "signature-invalid": problem(
    "/problems/licence-signature-invalid",
    "The signature does not match",
  ),
  "wrong-organisation": problem(
    "/problems/licence-wrong-organisation",
    "The licence is for another organisation",
  ),
  older: problem("/problems/licence-older", "The licence is older"),
};

export type LicenceFixture = keyof typeof licenceFixtures;
// J19's fixtures (J19 §6): the licence in each state, unlimited, absent and renewed, and the four refusals.
