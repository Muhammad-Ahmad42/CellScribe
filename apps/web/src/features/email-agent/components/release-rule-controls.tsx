"use client";

import { type Control, useController } from "react-hook-form";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type {
  AgentFormValues,
  AgentSettings,
  ReleaseRule,
} from "../schemas/agent-settings-schema";
import { KpiReportList } from "./kpi-report-list";
import { ReviewerFirstSwitch } from "./reviewer-first-switch";

type ReleaseRuleControlsProps = {
  words: AgentSettingsWords["agent"];
  control: Control<AgentFormValues>;
  saved: AgentSettings;
  rule: ReleaseRule;
  allowed: boolean;
  reasonId?: string;
  workspaceId: string;
};

const SWITCH_NAMES = ["kpi_report", "analysis_request"] as const;

type Switched = (typeof SWITCH_NAMES)[number];

const isSwitched = (type: string): type is Switched =>
  SWITCH_NAMES.some((each) => each === type);

export function ReleaseRuleControls(props: ReleaseRuleControlsProps) {
  const { words, control, saved, rule, allowed, reasonId } = props;
  const { field } = useController({
    control,
    name: `reviewerFirst.${rule.email_type}`,
  });
  if (!isSwitched(rule.email_type)) return null;
  const kpi = rule.email_type === "kpi_report";
  const help = kpi ? [words.kpiHelp, words.kpiListsHelp] : [words.analysisHelp];
  return (
    <div className="flex flex-col gap-4 pb-3">
      {kpi ? (
        <KpiReportList
          words={words}
          control={control}
          options={saved.list_options}
          allowed={allowed}
          workspaceId={props.workspaceId}
        />
      ) : null}
      <ReviewerFirstSwitch
        label={words.reviewerFirst}
        name={words.switchNames[rule.email_type]}
        help={help}
        checked={Boolean(field.value)}
        allowed={allowed}
        reasonId={reasonId}
        onChange={field.onChange}
      />
    </div>
  );
}
// The controls under an editable release rule (J10 §8): the daily reply's list for the KPI report, and its reviewer-first Switch.
