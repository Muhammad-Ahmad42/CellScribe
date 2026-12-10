import { type ServiceSource, sourceOf } from "@/config/data-source";

export interface SendSources {
  approvals: ServiceSource;
  emailAgent: ServiceSource;
}

const NEEDS_CONFIRMATION: readonly string[] = ["external_reply"];

export const sendSources = (): SendSources => ({
  approvals: sourceOf("approvals"),
  emailAgent: sourceOf("emailAgent"),
});

export function sendIsHeld(
  subjectType: string,
  { approvals, emailAgent }: SendSources = sendSources(),
): boolean {
  const mocked = approvals === "mock" && emailAgent === "mock";
  return NEEDS_CONFIRMATION.includes(subjectType) && !mocked;
}
// Until O6 confirms external sends (batch 3.4), approving one is held unless both sources it can leave through are mocks.
