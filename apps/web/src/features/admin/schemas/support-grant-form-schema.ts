import * as z from "@/lib/zod";

import type { ServiceHealthWords } from "../lib/service-health-words";
import type {
  GrantDuration,
  SupportGrantCreate,
} from "./support-grants-schema";

export const REASON_MIN = 10;
export const REASON_MAX = 500;

export interface GrantValues {
  granteeId: string;
  reason: string;
  hours: "24" | "72" | "168";
}

export const GRANT_DEFAULTS: GrantValues = {
  granteeId: "",
  reason: "",
  hours: "24",
};

export const grantDraftSchema = z.object({
  granteeId: z.string(),
  reason: z.string().check(z.maxLength(REASON_MAX * 2)),
  hours: z.enum(["24", "72", "168"]),
});

export function grantFormSchema(form: ServiceHealthWords["form"]) {
  return z.object({
    granteeId: z.string().check(z.minLength(1, form.personMissing)),
    reason: z.string().check(
      z.refine((value) => value.trim().length > 0, form.reasonMissing),
      z.refine(
        (value) =>
          value.trim().length === 0 || value.trim().length >= REASON_MIN,
        form.reasonShort,
      ),
      z.refine((value) => value.trim().length <= REASON_MAX, form.reasonLong),
    ),
    hours: z.enum(["24", "72", "168"]),
  });
}

export const toHours = (hours: string): GrantDuration =>
  hours === "168" ? 168 : hours === "72" ? 72 : 24;

export function toGrantRequest(values: GrantValues): SupportGrantCreate {
  return {
    grantee_id: values.granteeId,
    reason: values.reason.trim(),
    duration_hours: toHours(values.hours),
  };
}
// J21's grant form (J21 §8): a support person, a reason of 10 to 500 characters and a duration; the draft kept for a fresh check.
