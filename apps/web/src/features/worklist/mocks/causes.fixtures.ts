import type { CauseFamilyPage } from "../lib/worklist-types";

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

const wider: CauseFamilyPage = {
  data: [
    ...exportCauses.data,
    family("core", "Core", [["core_congestion", "core congestion"]]),
    family("power", "Power", [["site_power_loss", "site power loss"]]),
    family("configuration", "Configuration", [
      ["parameter_mismatch", "parameter mismatch"],
    ]),
    family("hardware", "Hardware", [["radio_unit_fault", "radio unit fault"]]),
    family("capacity", "Capacity", [["cell_overload", "cell overload"]]),
    family("external", "External", [
      ["third_party_interference", "outside interference"],
    ]),
  ],
  next_cursor: null,
};

export const causesFixtures = { exportCauses, wider };
// Mock only: the workspace's cause list, the export's three causes and a wider list with one test cause in each family.
