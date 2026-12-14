import type { components } from "@cellscribe/contracts";
import { z } from "zod";

export type DeviceEnrolment = components["schemas"]["DeviceEnrolment"];
type ContractEnrolled = components["schemas"]["DeviceEnrolled"];

export const deviceEnrolledSchema = z.object({
  device_id: z.string(),
  workspace: z.object({ id: z.string(), name: z.string() }),
  user: z.object({ id: z.string(), name: z.string() }),
});

export type DeviceEnrolled = z.infer<typeof deviceEnrolledSchema>;

export const enrolledMatchesContract = (
  value: ContractEnrolled,
): DeviceEnrolled => value;

export type BrowserOutcome =
  | { kind: "success"; name: string; accessToken: string }
  | { kind: "cancel" }
  | { kind: "error"; code: string };
// The enrolment body and answer of POST /v1/devices, checked against the contract, and the browser sign-in's outcomes.
