"use client";

import { useMemo } from "react";

import { useZoneClock } from "@/lib/reads";

import { kpiColumnsOf } from "../lib/column-map-rules";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMap, SourceTab } from "../schemas/column-map-schema";
import type { KpiFormula, KpiFormulaPage } from "../schemas/kpi-formula-schema";
import { useColumnMap, useKpiFormulas } from "./use-column-map";
import { useColumnMapForm } from "./use-column-map-form";
import { useColumnMapSave } from "./use-column-map-save";
import { useFileLoadAgain } from "./use-file-load-again";
import { useMappingTest } from "./use-mapping-test";

const NO_KPIS: readonly KpiFormula[] = [];

function accessOf(map: ColumnMap | null, page: KpiFormulaPage | null) {
  const mapHeld = map?.withheld_actions.find((each) => each.action === "save");
  const kpiHeld = page?.withheld_actions.find((each) => each.action === "edit");
  const canMap = map?.allowed_actions.includes("save") ?? false;
  const canKpis = page !== null && kpiHeld === undefined;
  const roles = mapHeld?.required_roles ?? kpiHeld?.required_roles ?? [];
  const viewOnly = map !== null && !canMap && !canKpis;
  return { canMap, canKpis, roles, viewOnly };
}

function testHeldOf(
  map: ColumnMap | null,
  keys: readonly string[],
  words: FileFormatsWords,
) {
  if (!map?.last_file) return words.test.noFile;
  if (!keys.includes("cell") || !keys.includes("date")) {
    return words.test.needCellDate;
  }
  const held = map.withheld_actions.find((each) => each.action === "test");
  return held ? held.reason : null;
}

export function useFileFormatsBody(
  workspaceId: string,
  tab: SourceTab,
  words: FileFormatsWords,
) {
  const mapRead = useColumnMap(workspaceId, tab.id);
  const kpiRead = useKpiFormulas(workspaceId);
  const map = mapRead.resource.data;
  const kpiPage = kpiRead.resource.data;
  const kpis = useMemo(() => kpiPage?.data ?? NO_KPIS, [kpiPage]);
  const form = useColumnMapForm({ map, kpis, words, sourceId: tab.id });
  const test = useMappingTest(mapRead.testStore, words);
  const { ref, store: mapStore } = mapRead;
  const stores = { ref, mapStore, kpiStore: kpiRead.store };
  const onSaved = test.clear;
  const save = useColumnMapSave({
    form,
    plan: { map, kpis },
    stores,
    words,
    onSaved,
  });
  const reload = useFileLoadAgain(workspaceId, words);
  const keys = form.values.columns;
  const derived = {
    access: accessOf(map, kpiPage),
    columns: map ? kpiColumnsOf(map, keys) : null,
    testHeld: testHeldOf(map, keys, words),
    zone: useZoneClock(workspaceId).zone,
  };
  return { mapRead, kpiRead, map, kpis, form, test, save, reload, ...derived };
}

export type FileFormatsBodyState = ReturnType<typeof useFileFormatsBody>;
// J8's body wired together (J8 §6, §7): both reads, the draft, its test and save, a load again, and what the person may change.
