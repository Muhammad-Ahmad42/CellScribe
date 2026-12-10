"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useFileFormatsBody } from "../hooks/use-file-formats-body";
import { assignmentsOf } from "../lib/column-map-targets";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { SourceTab } from "../schemas/column-map-schema";
import { FileFormatsBanners } from "./file-formats-banners";
import { FileFormatsFooter } from "./file-formats-footer";
import { FileFormatsMapping } from "./file-formats-mapping";
import { FileFormatsStatus } from "./file-formats-status";
import { FileFormatsTestPart } from "./file-formats-test-part";
import { FileFormatsViewOnly } from "./file-formats-view-only";
import { KpiFormulasTable } from "./kpi-formulas-table";

export type FileFormatsBodyProps = {
  workspaceId: string;
  tabs: readonly SourceTab[];
  tab: SourceTab;
  unmappedOnly: boolean;
  words: FileFormatsWords;
  access: AccessWords;
  onSource: (sourceId: string, dirty: boolean) => void;
  onShow: (value: string) => void;
};

export function FileFormatsBody(props: FileFormatsBodyProps) {
  const { workspaceId, tab, words, access } = props;
  const body = useFileFormatsBody(workspaceId, tab, words);
  const { map, form, test, save, reload } = body;
  const { canKpis, viewOnly, roles } = body.access;
  const lastFile = map?.last_file;
  const onLoad = () => (lastFile ? void reload.load(lastFile) : undefined);
  const columns = map ? assignmentsOf(map, form.values.columns) : [];
  return (
    <>
      {viewOnly ? (
        <FileFormatsViewOnly roles={roles} words={words.viewOnly} />
      ) : null}
      <FileFormatsBanners
        map={map}
        save={save.banner}
        loading={reload.busy}
        words={words}
        onLoad={onLoad}
      />
      <FileFormatsMapping {...props} body={body} />
      <FileFormatsTestPart test={test} words={words} />
      <KpiFormulasTable
        resource={body.kpiRead.resource}
        formulas={form.values.formulas}
        columns={body.columns}
        errors={form.shown ? form.issues.formulas : {}}
        readOnly={!canKpis}
        words={words}
        access={access}
        onChange={form.setFormula}
        onRetry={body.kpiRead.retry}
      />
      {viewOnly ? null : (
        <FileFormatsFooter
          testHeld={body.testHeld}
          testing={test.starting}
          canSave={save.canSave}
          saving={save.busy}
          words={words}
          onTest={() => void test.start({ columns })}
          onSave={() => void save.save()}
        />
      )}
      <FileFormatsStatus
        test={test.test}
        testing={test.testing}
        announced={form.announced}
        words={words.test}
      />
    </>
  );
}
// J8's body (J8 §4): the banner slot, the mapping frame with its tabs, the test result, the KPI formulas, the footer and the status.
