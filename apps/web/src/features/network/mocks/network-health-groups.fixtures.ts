import type { HealthGroupPage } from "../schemas/network-health-schema";

export interface HealthGroupSeed {
  id: string;
  name: string;
  cells: number;
  levels: string;
  critical: readonly number[];
}

export const HEALTH_GROUPS: readonly HealthGroupSeed[] = [
  {
    id: "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60",
    name: "North",
    cells: 140,
    levels: "00010000100133",
    critical: [12, 13],
  },
  {
    id: "019a6f41-8d32-7e4f-ab5c-2d3e4f5a6b71",
    name: "South",
    cells: 118,
    levels: "00100000001023",
    critical: [],
  },
  {
    id: "019a6f42-9e43-7f50-bc6d-3e4f5a6b7c82",
    name: "Central",
    cells: 204,
    levels: "01000100000123",
    critical: [13],
  },
  {
    id: "019a6f43-af54-7061-8d7e-4f5a6b7c8d93",
    name: "Coastal",
    cells: 96,
    levels: "00001000000012",
    critical: [],
  },
  {
    id: "019a6f44-b065-7172-9e8f-5a6b7c8d9ea4",
    name: "Industrial",
    cells: 88,
    levels: "10000010000011",
    critical: [],
  },
  {
    id: "019a6f45-c176-7283-af90-6b7c8d9eafb5",
    name: "Airport",
    cells: 310,
    levels: "00000000010001",
    critical: [],
  },
];

export const HEALTH_NORTH_ID = "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60";

export const healthGroups: HealthGroupPage = {
  data: HEALTH_GROUPS.map(({ id, name, cells }) => ({
    id,
    kind: "cluster",
    name,
    cell_count: cells,
  })),
  next_cursor: null,
};

export function healthGroupRef(id: string | undefined | null) {
  const seed = HEALTH_GROUPS.find((each) => each.id === id);
  if (!seed) return null;
  return { id: seed.id, name: seed.name, kind: "cluster" as const };
}
// D6's groups (D6 §6, Q9): D1's six, with D1's levels and critical days, so a heatmap row and the "Group" select agree.
