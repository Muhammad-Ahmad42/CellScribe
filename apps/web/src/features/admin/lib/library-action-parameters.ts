import { actionHintParameterValues } from "@cellscribe/contracts";

import type { ActionHintParameter } from "../schemas/library-action-schema";

export const PARAMETERS: readonly ActionHintParameter[] =
  actionHintParameterValues;

export function firstUnused(
  taken: readonly ActionHintParameter[],
): ActionHintParameter {
  return PARAMETERS.find((each) => !taken.includes(each)) ?? "tilt";
}
// The plan's five hint parameters in order (P82): tilt, power, handover offset, load balancing, carrier aggregation.
