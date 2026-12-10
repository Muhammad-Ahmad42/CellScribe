"use client";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";
import { type Counters, formulaText } from "../lib/formula-text";
import {
  type FormulaValues,
  KPI_BETTER,
  KPI_KINDS,
  type KpiFormula,
} from "../schemas/kpi-formula-schema";
import { KpiFormulaWeight } from "./kpi-formula-weight";
import { MappingTargetSelect } from "./mapping-target-select";

type KpiFormulaRowProps = {
  kpi: KpiFormula;
  values: FormulaValues;
  kpis: readonly KpiFormula[];
  volumes: readonly KpiFormula[];
  counters: Counters | null;
  error?: string;
  readOnly: boolean;
  words: FileFormatsWords;
  onChange: (part: Partial<FormulaValues>) => void;
};

const CELL =
  "whitespace-normal max-tablet:h-auto max-tablet:border-0 max-tablet:p-0";

export function KpiFormulaRow(props: KpiFormulaRowProps) {
  const { kpi, values, counters, readOnly, words, onChange } = props;
  const named = { kpi: kpi.name };
  const better = KPI_BETTER.map((value) => ({
    value,
    label: words.better[value],
  }));
  const kinds = KPI_KINDS.map((value) => ({
    value,
    label: words.kinds[value],
  }));
  const rate = values.agg === "ratio";
  return (
    <TableRow className="max-tablet:flex max-tablet:flex-col max-tablet:gap-2 max-tablet:border-b max-tablet:border-border max-tablet:p-4">
      <TableCell header className={`ps-card-inline ${CELL}`}>
        <span className="flex flex-col">
          <span className="font-medium">{kpi.name}</span>
          <span className="text-meta text-text-muted">{kpi.code}</span>
        </span>
      </TableCell>
      <TableCell className={CELL}>{kpi.unit}</TableCell>
      <TableCell className={CELL}>
        <MappingTargetSelect
          label={fillTemplate(words.formulas.betterName, named)}
          options={better}
          value={values.better}
          readOnly={readOnly}
          onChange={(value) =>
            onChange({ better: value === "lower" ? "lower" : "higher" })
          }
        />
      </TableCell>
      <TableCell className={CELL}>
        <MappingTargetSelect
          label={fillTemplate(words.formulas.kindName, named)}
          options={kinds}
          value={values.agg}
          readOnly={readOnly}
          onChange={(value) =>
            onChange({
              agg: KPI_KINDS.find((each) => each === value) ?? values.agg,
            })
          }
        />
      </TableCell>
      <TableCell className={`text-secondary ${CELL}`}>
        {formulaText(values, props.kpis, counters, words.formulaText)}
      </TableCell>
      <TableCell className={`pe-4 ${CELL}`}>
        <KpiFormulaWeight
          kpi={kpi}
          asked={rate && counters === null}
          counted={rate && counters !== null}
          weight={values.weight}
          volumes={props.volumes}
          error={props.error}
          readOnly={readOnly}
          words={words}
          onChange={(weight) => onChange({ weight })}
        />
      </TableCell>
    </TableRow>
  );
}
// One KPI on J8 (J8 §4, §6): its name and code, unit, which way is better, its kind, the formula in words and what weights it.
