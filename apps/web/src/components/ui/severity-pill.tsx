import type { ComponentProps } from "react";

import {
  octagonAlertGlyph,
  statusMinorGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import { Pill } from "./pill";

const LOOK = {
  critical: { tone: "critical", icon: octagonAlertGlyph },
  major: { tone: "warning", icon: triangleAlertGlyph },
  minor: { tone: "neutral", icon: statusMinorGlyph },
} as const;

export type Severity = keyof typeof LOOK;

export const SEVERITY_EDGE = {
  critical: "critical",
  major: "warning",
  minor: "neutral",
} as const satisfies Record<Severity, string>;

type SeverityPillProps = {
  severity: Severity;
  words: Readonly<Record<Severity, string>>;
  size?: ComponentProps<typeof Pill>["size"];
  ground?: boolean;
  className?: string;
};

export function SeverityPill({ severity, words, ...rest }: SeverityPillProps) {
  return (
    <Pill {...LOOK[severity]} {...rest}>
      {words[severity]}
    </Pill>
  );
}
// An issue's severity (02 · S11): Critical, Major or Minor as a Pill with its icon and word, never colour alone; its card edge (P243).
