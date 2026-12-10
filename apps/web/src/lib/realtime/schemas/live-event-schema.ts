import { type components, liveEventTypeValues } from "@cellscribe/contracts";
import * as z from "@/lib/zod";

export type LiveEvent = components["schemas"]["LiveEvent"];
export type LiveEventType = components["schemas"]["LiveEventType"];

const eventTypes: ReadonlySet<string> = new Set(liveEventTypeValues);

export function isLiveEventType(value: string): value is LiveEventType {
  return eventTypes.has(value);
}

export const liveEventTypeSchema = z.enum(liveEventTypeValues);

export const liveEventSchema = z.object({
  type: liveEventTypeSchema,
  resource_type: z.nullable(z.string()),
  resource_id: z.nullable(z.string()),
  version: z.nullable(z.string()),
});
// The Zod schema of one live event (06 §6.5, B7): a type, a resource reference and a version, never content.
