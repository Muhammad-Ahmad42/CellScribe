import { Tooltip } from "@/components/overlays/tooltip";
import { RuleRow } from "@/components/ui/rule-row";

import { type Clock, momentText } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { ReportArrival } from "../schemas/service-health-schema";

type ServiceHealthReportRowsProps = {
  report: ReportArrival;
  clock: Clock;
  words: ServiceHealthWords;
};

export function ServiceHealthReportRows(props: ServiceHealthReportRowsProps) {
  const { report, clock, words } = props;
  const rows = words.report;
  const last = report.last_arrived_at;
  const usual = report.usual_at ?? (
    <Tooltip content={rows.noUsualTip} describes>
      <span tabIndex={0} className="focus-visible:focus-ring">
        {words.dash}
      </span>
    </Tooltip>
  );
  return (
    <dl className="flex flex-col">
      <RuleRow
        described
        item={rows.lastReport}
        approver={last ? momentText(last, clock, words) : words.dash}
      />
      <RuleRow described item={rows.usualTime} approver={usual} />
      <RuleRow
        described
        item={rows.alertAfter}
        approver={report.alert_after ?? words.dash}
      />
    </dl>
  );
}
// One source's rows on J21's Daily report card (J21 §4.1): last report, usual time with its tooltip when unset, and alert time.
