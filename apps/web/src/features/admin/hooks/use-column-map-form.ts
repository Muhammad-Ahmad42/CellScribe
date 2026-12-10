"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { fillTemplate } from "@/lib/format";
import { useUnsaved } from "@/lib/unsaved";

import { mappingIssues } from "../lib/column-map-rules";
import { columnKeysOf, targetLabel } from "../lib/column-map-targets";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMap } from "../schemas/column-map-schema";
import {
  type FormulaValues,
  formulaValuesOf,
  type KpiFormula,
} from "../schemas/kpi-formula-schema";

export type MappingValues = { columns: string[]; formulas: FormulaValues[] };

type FormConfig = {
  map: ColumnMap | null;
  kpis: readonly KpiFormula[];
  words: FileFormatsWords;
  sourceId: string;
};

function useBaseline(map: ColumnMap | null, kpis: readonly KpiFormula[]) {
  return useMemo<MappingValues>(
    () => ({
      columns: map ? columnKeysOf(map) : [],
      formulas: kpis.map(formulaValuesOf),
    }),
    [map, kpis],
  );
}

function useMappingDraft(baseline: MappingValues, sourceId: string) {
  const form = useForm<MappingValues>({ defaultValues: baseline });
  const shown = useRef(sourceId);
  useEffect(() => {
    const same = shown.current === sourceId;
    shown.current = sourceId;
    form.reset(baseline, { keepDirtyValues: same });
  }, [form, baseline, sourceId]);
  const columns = useWatch({ control: form.control, name: "columns" });
  const formulas = useWatch({ control: form.control, name: "formulas" });
  const values = { columns: columns ?? [], formulas: formulas ?? [] };
  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  useUnsaved(dirty);
  return { form, values, dirty };
}

export function useColumnMapForm({ map, kpis, words, sourceId }: FormConfig) {
  const baseline = useBaseline(map, kpis);
  const { form, values, dirty } = useMappingDraft(baseline, sourceId);
  const [attempted, setAttempted] = useState(false);
  const [announced, setAnnounced] = useState("");
  const labelOf = (key: string) => targetLabel(key, kpis, words.targets);
  const input = { map, keys: values.columns, kpis, formulas: values.formulas };
  const issues = mappingIssues(input, labelOf, words.rules);
  const setTarget = (index: number, key: string) => {
    form.setValue(`columns.${index}`, key, { shouldDirty: true });
    const header = map?.columns[index]?.header ?? "";
    const target = labelOf(key);
    setAnnounced(fillTemplate(words.mapping.announce, { header, target }));
  };
  const setFormula = (index: number, part: Partial<FormulaValues>) => {
    const held = values.formulas[index];
    if (!held) return;
    form.setValue(
      `formulas.${index}`,
      { ...held, ...part },
      { shouldDirty: true },
    );
  };
  const shown = dirty || attempted;
  return {
    values,
    baseline,
    dirty,
    issues,
    shown,
    announced,
    setTarget,
    setFormula,
    attempt: () => setAttempted(true),
  };
}

export type ColumnMapForm = ReturnType<typeof useColumnMapForm>;
// J8's draft in React Hook Form (J8 §7): each column's target and each KPI's formula, the rules checked, the guard held while it differs.
