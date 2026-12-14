import type { RadioReading } from "../schemas/radio";
import type { RadioSummary } from "../schemas/results";

export function summarise(reading: RadioReading | null): RadioSummary | null {
  const serving = reading?.serving;
  if (!reading || !serving) return null;
  return {
    cell: serving.name ?? `PCI ${serving.pci}`,
    mode: reading.mode,
    rsrp: serving.rsrp,
    rsrq: serving.rsrq,
    sinr: serving.sinr,
    handover_to: null,
  };
}
// The radio at the moment a test ends, from the latest reading (K6-Q3 asks for the median over the test once samples are stored).
