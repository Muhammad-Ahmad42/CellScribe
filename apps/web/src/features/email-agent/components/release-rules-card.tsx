"use client";

import { type Control, useWatch } from "react-hook-form";

import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";
import { RuleRow } from "@/components/ui/rule-row";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type {
  AgentFormValues,
  AgentSettings,
} from "../schemas/agent-settings-schema";
import { ReleaseRuleControls } from "./release-rule-controls";
import { SettingsCard } from "./settings-card";

type ReleaseRulesCardProps = {
  words: AgentSettingsWords["agent"];
  control: Control<AgentFormValues>;
  saved: AgentSettings;
  allowed: boolean;
  reasonId?: string;
  workspaceId: string;
};

const SWITCHED = {
  kpi_report: ["kpiOwn", "kpiReviewer"],
  analysis_request: ["analysisOwn", "analysisReviewer"],
} as const;

function ruleText(
  words: AgentSettingsWords["agent"],
  rule: AgentSettings["release_rules"][number],
  reviewerFirst: boolean | undefined,
) {
  const keys = SWITCHED[rule.email_type as keyof typeof SWITCHED];
  if (!rule.editable || !keys || reviewerFirst === undefined) {
    return rule.rule_label;
  }
  if (reviewerFirst === rule.reviewer_first) return rule.rule_label;
  return words.ruleText[keys[reviewerFirst ? 1 : 0]];
}

export function ReleaseRulesCard(props: ReleaseRulesCardProps) {
  const { words, control, saved } = props;
  const chosen = useWatch({ control, name: "reviewerFirst" });
  const hasFixed = saved.release_rules.some(({ editable }) => !editable);
  return (
    <SettingsCard title={words.rulesTitle} line={words.rulesLine}>
      <div className="flex flex-col">
        {saved.release_rules.map((rule) => (
          <div key={rule.email_type} className="flex flex-col gap-3">
            <RuleRow
              item={words.types[rule.email_type]}
              approver={ruleText(words, rule, chosen[rule.email_type])}
            />
            {rule.editable ? (
              <ReleaseRuleControls {...props} rule={rule} />
            ) : null}
          </div>
        ))}
      </div>
      {hasFixed ? (
        <p className="text-meta text-text-muted">{words.fixedLine}</p>
      ) : null}
      {saved.autonomy === "observe" ? (
        <Banner tone="info" compact icon={infoGlyph}>
          <strong className="font-semibold">{words.observeBannerLead}</strong>{" "}
          {words.observeBanner}
        </Banner>
      ) : null}
    </SettingsCard>
  );
}
// J10's Release rules card (J10 §4, §8): one row per email type in F2's order, controls where editable, the fixed line and Observe's note.
