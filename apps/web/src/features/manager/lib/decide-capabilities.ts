import { CAPABILITIES, type Capability } from "@/config/capabilities";

export const DECIDE_CAPABILITIES: readonly Capability[] = CAPABILITIES.filter(
  (capability) =>
    capability === "notes.approve" ||
    capability.startsWith("approvals.decide."),
);
// The capabilities that let a person approve an item, read from the contract's list: without any, H1 shows its view-only banner.
