import { checkGlyph, circleXGlyph } from "@/components/ui/icons";
import { fillTemplate, formatNumber } from "@/lib/format";

import type { Email } from "../schemas/email-schema";
import type { RunWords } from "./run-words";
import { plainLine, type TimedLine, timedLine } from "./timed-line";

type Check = Email["gate_checks"][number];

export interface GateRow {
  key: Check["check"];
  label: string;
  tone: "neutral" | "critical" | "outline";
  icon: typeof checkGlyph | null;
  word: string;
  detail: TimedLine | null;
}

const MEGABYTE = 1_000_000;

function filesDetail(email: Email, words: RunWords["gate"]): TimedLine {
  const files = email.attachments;
  if (!files.length) return plainLine(words.filesNone);
  const bytes = files.reduce((sum, { bytes: size }) => sum + size, 0);
  const type = files[0]?.name.split(".").pop() ?? "";
  const size = formatNumber(bytes / MEGABYTE, 1);
  return plainLine(
    fillTemplate(words.filesDetail, { count: files.length, type, size }),
  );
}

function detailOf(email: Email, check: Check, words: RunWords["gate"]) {
  const passed = check.result === "passed";
  if (check.check === "files" && passed) return filesDetail(email, words);
  if (check.check === "scan" && passed) {
    const count = email.attachments.length;
    if (!count) return plainLine(words.scanNone);
    return timedLine(words.scanDetail, email.received_at, { count });
  }
  if (check.check === "allowlist" && passed && check.detail) {
    return plainLine(fillTemplate(words.matches, { pattern: check.detail }));
  }
  return check.detail ? plainLine(check.detail) : null;
}

export function gateRows(email: Email, words: RunWords["gate"]): GateRow[] {
  return email.gate_checks.map((check) => {
    const base = { key: check.check, label: words[check.check] };
    if (check.result === "not_checked") {
      return {
        ...base,
        tone: "outline",
        icon: null,
        word: words.notChecked,
        detail: null,
      };
    }
    const passed = check.result === "passed";
    const word = words[`${check.check}${passed ? "Passed" : "Failed"}`];
    return {
      ...base,
      tone: passed ? "neutral" : "critical",
      icon: passed ? checkGlyph : circleXGlyph,
      word,
      detail: detailOf(email, check, words),
    };
  });
}
// The four gate checks of an email as rows (F3 §8): the label, the pill's tone and word, and the detail, with its time where it has one.
