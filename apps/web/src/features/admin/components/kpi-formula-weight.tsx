import { fillTemplate } from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { KpiFormula } from "../schemas/kpi-formula-schema";
import { MappingTargetSelect } from "./mapping-target-select";

type KpiFormulaWeightProps = {
  kpi: KpiFormula;
  asked: boolean;
  counted: boolean;
  weight: number | null;
  volumes: readonly KpiFormula[];
  error?: string;
  readOnly: boolean;
  words: FileFormatsWords;
  onChange: (slot: number) => void;
};

export function KpiFormulaWeight(props: KpiFormulaWeightProps) {
  const { kpi, asked, counted, volumes, words } = props;
  if (!asked) {
    return (
      <span className="flex flex-col">
        <span>{words.formulaText.none}</span>
        {counted ? (
          <span className="text-meta text-text-muted">
            {words.formulas.notNeeded}
          </span>
        ) : null}
      </span>
    );
  }
  const options = volumes.map((each) => ({
    value: String(each.slot),
    label: each.name,
  }));
  return (
    <MappingTargetSelect
      label={fillTemplate(words.formulas.weightName, { kpi: kpi.name })}
      options={options}
      value={props.weight === null ? "" : String(props.weight)}
      placeholder={words.formulaText.none}
      error={props.error}
      disabledLine={options.length === 0 ? words.rules.noVolume : undefined}
      readOnly={props.readOnly}
      onChange={(value) => props.onChange(Number(value))}
    />
  );
}
// J8's "Weighted by" (J8 §6): a dash when the counters are mapped, else the volume KPI that weights the rate, or why none can be chosen.
