import type { CauseFamilyPage } from "../schemas/library-action-schema";

const family = (code: string, name: string, causes: [string, string][]) => ({
  code,
  name,
  causes: causes.map(([cause, label]) => ({ code: cause, name: label })),
});

const exportCauses: CauseFamilyPage = {
  data: [
    family("transport", "Transport", [["x2_link_fault", "X2 link degraded"]]),
    family("mobility", "Mobility", [
      ["missing_neighbour", "missing neighbour relation"],
    ]),
    family("radio", "Radio", [["uplink_interference", "uplink interference"]]),
  ],
  next_cursor: null,
};

const empty: CauseFamilyPage = { data: [], next_cursor: null };

export const actionLibraryCausesFixtures = { exportCauses, empty };
// Mock only: J13's cause list (J13 §6; N15 open), the export's three causes by family, or none.
