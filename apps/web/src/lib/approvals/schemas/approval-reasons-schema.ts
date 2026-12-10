import {
  approvalReasonCodeValues,
  approvalSubjectTypeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export const approvalReasonsSchema = z.object({
  data: z.array(
    z.object({
      subject_type: z.enum(approvalSubjectTypeValues),
      reasons: z.array(
        z.object({
          code: z.enum(approvalReasonCodeValues),
          chip: z.string(),
          short: z.string(),
        }),
      ),
    }),
  ),
});
// The Zod shape of GET /approvals/reasons (O7-Q5 (a)): per subject type, the reasons with their chip and short words.
