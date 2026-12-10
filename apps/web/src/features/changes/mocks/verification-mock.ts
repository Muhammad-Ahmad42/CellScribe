import { scenarioFor } from "@/lib/mock/controls";

import type { Verification, WithheldAction } from "../lib/verification-types";
import {
  fieldResult,
  VERIFICATIONS,
  verificationPartial,
  verificationPassed,
} from "./verification.fixtures";
import {
  failIf,
  failWith,
  mockCan,
  variantNow,
  VERIFICATION_SOURCE,
  verificationProblems,
} from "./verification-mock-read";
import { acceptanceOf, replacedBy } from "./verification-mock-state";

const MALIK = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a71",
  name: "Sara Malik",
};

const withheld = (action: string): WithheldAction => ({
  action,
  code: "missing_capability",
  reason: "Engineers accept and rerun verdicts",
  required_roles: ["Engineer"],
});

function passedForm(found: Verification): Verification {
  const chosen = variantNow();
  if (chosen === "verificationWithField") {
    return { ...found, field_result: fieldResult };
  }
  const partial = scenarioFor(VERIFICATION_SOURCE) === "partial";
  if (chosen === "verificationPartial" || partial) return verificationPartial;
  if (chosen === "verificationAccepted") {
    const accepted = { by: MALIK, at: "2026-11-21T05:30:00Z" };
    return { ...found, accepted, allowed_actions: ["rerun"], version: 2 };
  }
  return found;
}

export function baseVerification(verificationId: string): Verification {
  failIf("verificationFails");
  const found = VERIFICATIONS[verificationId];
  if (!found) return failWith(verificationProblems.notFound);
  return found.id === verificationPassed.id ? passedForm(found) : found;
}

function permitted(verification: Verification): Verification {
  if (!verification.latest) {
    return { ...verification, allowed_actions: [], withheld_actions: [] };
  }
  if (mockCan("verifications.run")) return verification;
  return {
    ...verification,
    allowed_actions: [],
    withheld_actions: verification.allowed_actions.map(withheld),
  };
}

export function verificationNow(
  verificationId: string,
  rerunDone: Verification | null,
): Verification {
  const found = rerunDone ?? baseVerification(verificationId);
  const latest = found.latest && replacedBy(found.id) === null;
  const kept = acceptanceOf(found.id);
  const accepted = kept?.accepted ?? found.accepted;
  const allowed = found.allowed_actions.filter(
    (action) => action !== "accept" || accepted === null,
  );
  return permitted({
    ...structuredClone(found),
    ...(kept ?? {}),
    latest,
    accepted,
    allowed_actions: allowed,
  });
}
// Mock only: a verification as it stands now: the toolbar's form, superseded by a finished rerun, accepted, and the role's actions.
