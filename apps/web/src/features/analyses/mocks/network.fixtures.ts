import type { KpiSummary, NetworkHealth } from "../schemas/network-schema";

const CHECKED_AT = "2026-11-18T05:40:00Z";

const northRegion: KpiSummary = {
  checked_at: CHECKED_AT,
  day: "2026-11-17",
  data: [
    {
      kpi_code: "availability",
      kpi_name: "Availability",
      value: 99.2,
      unit: "%",
      comparison: { kind: "target", value: 99.0 },
      severity: null,
      trend: {
        values: [
          99.3, 99.4, 99.3, 99.4, 99.3, 99.4, 99.3, 99.4, 99.3, 99.3, 99.4,
          99.3, 99.2,
        ],
        band: { low: 98.9, high: 99.6 },
        episode_from: null,
      },
    },
    {
      kpi_code: "pscell_change_sr",
      kpi_name: "PSCell change success",
      value: 51.5,
      unit: "%",
      comparison: { kind: "normal", value: 74.5 },
      severity: "critical",
      trend: {
        values: [
          74.5, 75.9375, 73.0625, 74.5, 75.9375, 74.5, 73.0625, 74.5, 74.5,
          75.9375, 73.0625, 64.4375, 51.5,
        ],
        band: { low: 68.75, high: 78.8125 },
        episode_from: "2026-11-16",
      },
    },
    {
      kpi_code: "dl_throughput",
      kpi_name: "Downlink throughput",
      value: 41,
      unit: "Mbps",
      comparison: { kind: "normal", value: 47 },
      severity: null,
      trend: {
        values: [48, 47, 48, 47, 46, 47, 45, 45, 44, 43, 43, 42, 41],
        band: { low: 44, high: 51 },
        episode_from: null,
      },
    },
    {
      kpi_code: "call_drop_rate",
      kpi_name: "Call drop rate",
      value: 0.7,
      unit: "%",
      comparison: { kind: "normal", value: 0.6 },
      severity: null,
      trend: {
        values: [
          0.55, 0.58, 0.55, 0.58, 0.55, 0.58, 0.61, 0.58, 0.61, 0.64, 0.64,
          0.67, 0.7,
        ],
        band: { low: 0.46, high: 0.67 },
        episode_from: null,
      },
    },
  ],
};

const LEVELS: Record<string, string> = {
  "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60 North": "00010000100133",
  "019a6f41-8d32-7e4f-ab5c-2d3e4f5a6b71 South": "00100000001023",
  "019a6f42-9e43-7f50-bc6d-3e4f5a6b7c82 Central": "01000100000123",
  "019a6f43-af54-7061-8d7e-4f5a6b7c8d93 Coastal": "00001000000012",
  "019a6f44-b065-7172-9e8f-5a6b7c8d9ea4 Industrial": "10000010000011",
  "019a6f45-c176-7283-af90-6b7c8d9eafb5 Airport": "00000000010001",
};

const CRITICAL = new Set(["North 12", "North 13", "Central 13"]);

function dayOf(index: number): string {
  return `2026-11-${String(4 + index).padStart(2, "0")}`;
}

function groupOf([key, levels]: [string, string]) {
  const [id = "", name = ""] = key.split(" ");
  return {
    id,
    name,
    days: [...levels].map((level, index) => ({
      day: dayOf(index),
      level: Number(level),
      critical: CRITICAL.has(`${name} ${index}`),
    })),
  };
}

const networkHealth: NetworkHealth = {
  checked_at: CHECKED_AT,
  from: "2026-11-04",
  to: "2026-11-17",
  groups: Object.entries(LEVELS).map(groupOf),
};

const withGaps = (group: NetworkHealth["groups"][number]) => ({
  ...group,
  days: group.days.map((day) =>
    group.name === "South" && day.day === "2026-11-08"
      ? { ...day, level: null }
      : day,
  ),
});

export const networkFixtures = {
  kpiSummary: northRegion,
  kpiGap: {
    ...northRegion,
    data: northRegion.data.map((kpi) =>
      kpi.kpi_code === "dl_throughput" ? { ...kpi, value: null } : kpi,
    ),
  } satisfies KpiSummary,
  networkHealth,
  networkGaps: {
    ...networkHealth,
    groups: networkHealth.groups.map(withGaps),
  } satisfies NetworkHealth,
};
// The V1 network fixtures of D1 §6: North region's four key KPIs with 13-day trends and six groups by day, as the board draws them.
