import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";

const CELL = "max-tablet:hidden";

export function WorkspaceSettingsKpiHead({
  words,
}: {
  words: WorkspaceSettingsWords["kpis"];
}) {
  return (
    <>
      <TableHeadCell className={CELL}>{words.kpi}</TableHeadCell>
      <TableHeadCell className={CELL}>{words.unit}</TableHeadCell>
      <TableHeadCell className={CELL}>{words.better}</TableHeadCell>
      <TableHeadCell className={CELL}>{words.target}</TableHeadCell>
      <TableHeadCell className={CELL}>{words.alarm}</TableHeadCell>
    </>
  );
}
// The head of J6's KPI table (J6 §4): KPI, Unit, Better when, Target and Alarm level, hidden on phones where rows become cards.
