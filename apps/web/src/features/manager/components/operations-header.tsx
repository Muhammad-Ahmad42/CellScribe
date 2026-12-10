"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { PageHeader } from "@/components/layout/page-header";
import { FilterSelect } from "@/components/ui/filter-select";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatLongDate, zoneOffset } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useWorkspace } from "@/lib/session";
import { operationsPeriodValues } from "@cellscribe/contracts";

import type { OperationsWords } from "../lib/operations-words";
import type { OperationsPeriod } from "../schemas/operations-schema";

type HeaderProps = {
  workspaceId: string;
  period: OperationsPeriod;
  onPeriod: (period: OperationsPeriod) => void;
  words: OperationsWords;
};

const isPeriod = (value: string): value is OperationsPeriod =>
  operationsPeriodValues.some((each) => each === value);

export function OperationsHeader(props: HeaderProps) {
  const { workspaceId, period, onPeriod, words } = props;
  const { zone, now } = useZoneClock(workspaceId);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const line = (
    <DeferredTooltip
      side="bottom"
      content={fillTemplate(words.zone.tip, {
        zone,
        offset: zoneOffset(zone, now),
      })}
    >
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {fillTemplate(words.line, {
          date: formatLongDate(now, zone),
          workspace,
        })}
        <VisuallyHidden>
          {fillTemplate(words.zone.hidden, { zone })}
        </VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
  return (
    <PageHeader
      title={words.title}
      description={line}
      actions={
        <FilterBar>
          <FilterSelect
            label={words.period.label}
            value={period}
            onValueChange={(next) => {
              if (isPeriod(next)) onPeriod(next);
            }}
            options={operationsPeriodValues.map((value) => ({
              value,
              label: words.period[value],
            }))}
          />
        </FilterBar>
      }
    />
  );
}
// H3's page header (H3 §4, §8): the title, the dated line in the workspace's zone with its tooltip, and the labelled period dropdown.
