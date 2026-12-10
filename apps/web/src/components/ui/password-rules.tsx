import type { HTMLAttributes } from "react";

import {
  checkGlyph,
  circleXGlyph,
  type Glyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";
import { mergeClasses, tv } from "@/lib/styling/variants";

import { Icon } from "./icon";

export type PasswordRuleStatus = "unmet" | "met" | "failed";

export type PasswordRule = {
  id: string;
  label: string;
  status: PasswordRuleStatus;
};

const rule = tv({
  base: "flex items-start gap-2 text-meta",
  variants: {
    status: {
      unmet: "text-text-muted",
      met: "text-success",
      failed: "text-critical",
    },
  },
});

const marks: Record<PasswordRuleStatus, Glyph> = {
  unmet: statusUnknownGlyph,
  met: checkGlyph,
  failed: circleXGlyph,
};

type PasswordRulesProps = Omit<HTMLAttributes<HTMLUListElement>, "children"> & {
  rules: readonly PasswordRule[];
  statusWords: Record<PasswordRuleStatus, string>;
  allMetMessage: string;
};

export function PasswordRules({
  rules,
  statusWords,
  allMetMessage,
  className,
  ...rest
}: PasswordRulesProps) {
  const allMet = rules.every((item) => item.status === "met");
  return (
    <>
      <ul className={mergeClasses("flex flex-col gap-1", className)} {...rest}>
        {rules.map((item) => (
          <li key={item.id} className={rule({ status: item.status })}>
            <Icon
              glyph={marks[item.status]}
              size="sm"
              className="mt-icon-nudge"
            />
            <span>
              {item.label}
              <span className="sr-only"> {statusWords[item.status]}</span>
            </span>
          </li>
        ))}
      </ul>
      <span role="status" className="sr-only">
        {allMet ? allMetMessage : ""}
      </span>
    </>
  );
}
// The PasswordRules list (P57): each rule not met, met or failed, as an icon plus words, with one polite status when all are met.
