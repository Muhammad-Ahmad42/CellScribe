import { resultText } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackKpi } from "../schemas/compliance-pack-schema";
import { ComplianceKpiDash } from "./compliance-kpi-dash";

type ResultValueProps = { kpi: PackKpi; words: ComplianceWords };

export function ResultValue({ kpi, words }: ResultValueProps) {
  const shown = resultText(kpi.result, kpi.kpi.unit);
  return shown ? <>{shown}</> : <ComplianceKpiDash kpi={kpi} words={words} />;
}
// A KPI's result (G3 §8): one decimal and its unit, or a dash with its reason.
