import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { ReportArrival } from "../schemas/service-health-schema";
import { ServiceHealthLink } from "./service-health-link";
import { ServiceHealthReportRows } from "./service-health-report-rows";

type ServiceHealthReportProps = {
  workspaceId: string;
  reports: ReportArrival[];
  clock: Clock;
  words: ServiceHealthWords;
};

export function ServiceHealthReport(props: ServiceHealthReportProps) {
  const { workspaceId, reports, clock, words } = props;
  const many = reports.length > 1;
  return (
    <>
      {reports.map((report) => (
        <div key={report.source_id} className="flex flex-col gap-1">
          {many ? (
            <span className="text-label text-text-muted">
              {displayName(report.source_label)}
            </span>
          ) : null}
          <ServiceHealthReportRows
            report={report}
            clock={clock}
            words={words}
          />
        </div>
      ))}
      <ServiceHealthLink
        href={hrefFor("settings.dataSources", { workspaceId })}
        capability="sources.read"
        className="-ms-3 mt-auto self-start"
      >
        {words.report.link}
      </ServiceHealthLink>
    </>
  );
}
// J21's Daily report card body (J21 §4.1): each source's rows, under its name when there are several, and the data sources link.
