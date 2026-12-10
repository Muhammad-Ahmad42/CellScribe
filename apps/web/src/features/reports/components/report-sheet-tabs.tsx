"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Tabs } from "@/components/ui/tabs";

import { useFigureParam } from "../hooks/use-figure-param";
import { useSheetParam } from "../hooks/use-sheet-param";
import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportRead } from "../schemas/report-schema";
import { ReportSheetPanel } from "./report-sheet-panel";

type ReportSheetTabsProps = {
  workspaceId: string;
  report: ReportRead;
  words: PreviewWords;
  access: AccessWords;
};

export function ReportSheetTabs(props: ReportSheetTabsProps) {
  const { workspaceId, report, words, access } = props;
  const { active, select } = useSheetParam(report.sheets);
  const openFigure = useFigureParam();
  if (active === null) return null;
  const items = report.sheets.map((sheet) => ({
    value: sheet.id,
    label: sheet.title,
    content: (
      <ReportSheetPanel
        workspaceId={workspaceId}
        report={report}
        sheet={sheet}
        words={words}
        access={access}
        onFigure={openFigure}
      />
    ),
  }));
  return (
    <Tabs
      label={words.sheets.tabs}
      items={items}
      value={active}
      onValueChange={select}
      activationMode="automatic"
      listClassName="ps-card-inline max-tablet:overflow-x-auto max-tablet:overflow-y-hidden tablet:flex-wrap"
    />
  );
}
// G2's sheet tabs (G2 §4.1, §12): one tab per sheet in the API's order, the shown one in ?sheet=, each panel loading on show.
