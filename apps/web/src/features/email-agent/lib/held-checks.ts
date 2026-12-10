import {
  checkGlyph,
  circleXGlyph,
  type Glyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import type { QuarantineWords } from "./quarantine-words";

export type CheckPill = {
  key: string;
  tone: "neutral" | "critical" | "outline";
  icon: Glyph;
  label: string;
};

const pass = (key: string, label: string): CheckPill => ({
  key,
  tone: "neutral",
  icon: checkGlyph,
  label,
});

const fail = (key: string, label: string): CheckPill => ({
  key,
  tone: "critical",
  icon: circleXGlyph,
  label,
});

const unknown = (key: string, label: string): CheckPill => ({
  key,
  tone: "outline",
  icon: statusUnknownGlyph,
  label,
});

const FILE_REASONS = {
  infected: "infected",
  type_not_allowed: "type_not_allowed",
  too_large: "too_large",
  archive_limits: "archive_limits",
} as const;

function fileFailures(email: QuarantinedEmail, words: QuarantineWords) {
  const verdicts = new Set(email.attachments.map(({ verdict }) => verdict));
  return Object.entries(FILE_REASONS)
    .filter(([verdict]) => verdicts.has(verdict as keyof typeof FILE_REASONS))
    .map(([verdict, reason]) => fail(verdict, words.reasons[reason]));
}

function attachmentPills(email: QuarantinedEmail, words: QuarantineWords) {
  const { result } = email.checks.attachments;
  if (result === "not_checked")
    return [unknown("files", words.checks.notScanned)];
  if (result === "failed") return fileFailures(email, words);
  const count = email.attachments.length;
  const label = count
    ? pluralTemplate(words.checks.attachments, count)
    : words.checks.noAttachments;
  return [pass("files", label)];
}

function limitPill(email: QuarantinedEmail, words: QuarantineWords) {
  const { result } = email.checks.rate_limit;
  if (result === "passed") return pass("limits", words.checks.limits);
  if (result === "not_checked") {
    return unknown("limits", words.checks.limitsNotChecked);
  }
  const reason = email.reasons.includes("workspace_limit")
    ? "workspace_limit"
    : "sender_limit";
  return fail("limits", words.reasons[reason]);
}

export function checkPills(
  email: QuarantinedEmail,
  words: QuarantineWords,
): CheckPill[] {
  const { allowlist, authentication } = email.checks;
  const list =
    allowlist.result === "passed"
      ? pass("allowlist", words.checks.allowlist)
      : allowlist.result === "failed"
        ? fail("allowlist", words.reasons.sender_not_allowed)
        : unknown("allowlist", words.checks.allowlistNotChecked);
  const auth =
    authentication.result === "passed"
      ? pass("auth", words.checks.authentication)
      : authentication.result === "failed"
        ? fail("auth", words.reasons.authentication_failed)
        : unknown("auth", words.checks.authNotChecked);
  return [
    list,
    auth,
    ...attachmentPills(email, words),
    limitPill(email, words),
  ];
}
// The gate's checks as Pills (F7 §8.1): passed neutral with a check, failed critical with a cross, not checked outlined.
