import type { EnergyWords } from "../lib/energy-words";
import type { Guardrail } from "../schemas/energy-schema";
import { EnergyGuardrailPill } from "./energy-guardrail-pill";

type EnergyGuardrailListProps = {
  guardrails: readonly Guardrail[];
  words: EnergyWords;
};

export function EnergyGuardrailList({
  guardrails,
  words,
}: EnergyGuardrailListProps) {
  return (
    <ul className="flex flex-col items-start gap-1 py-1">
      {guardrails.map((each) => (
        <li key={each.kpi_name} className="flex items-center gap-2">
          <span className="text-meta text-text-muted">{each.kpi_name}</span>
          <EnergyGuardrailPill state={each.state} words={words} />
        </li>
      ))}
    </ul>
  );
}
// The guardrails of one candidate in the table and the phone card: each KPI with its state.
