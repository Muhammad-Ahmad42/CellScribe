import type { VisitCell, VisitPlan, VisitPoint } from "../schemas/visit";

function cell(
  site: string,
  sector: number,
  pci: number,
  azimuth: number | null,
): VisitCell {
  return {
    id: `cell-${site}-${sector}`,
    name: `NR_${site}_${sector}`,
    sector,
    band: "n78",
    pci,
    azimuth_deg: azimuth,
    open_issue: null,
  };
}

function point(
  site: string,
  number: number,
  east: number,
  north: number,
): VisitPoint {
  return {
    id: `point-${site}-${number}`,
    number,
    label: `Point ${number}`,
    east,
    north,
    tested_at: null,
  };
}

export const cells0412: VisitCell[] = [
  cell("0412", 1, 225, 30),
  {
    ...cell("0412", 2, 226, 150),
    open_issue: {
      severity: "critical",
      kpi_name: "PSCell change success",
      day: "2026-11-17",
      severity_reason: "Second day below normal on a busy cell",
    },
  },
  cell("0412", 3, 227, 270),
];

export const cells0388: VisitCell[] = [
  cell("0388", 1, 311, 60),
  cell("0388", 2, 312, 200),
];

export const cells0174: VisitCell[] = [
  cell("0174", 1, 402, 0),
  cell("0174", 2, 403, 120),
  cell("0174", 3, 404, null),
];

const TESTS: VisitPlan["tests"] = ["download", "upload", "latency", "web"];

export function standardPlan(site: string, points: VisitPoint[]): VisitPlan {
  return {
    id: `plan-${site}`,
    name: "Standard test",
    tests: TESTS,
    mode: "points",
    points,
    route_length_m: null,
  };
}

export const points0412 = [
  point("0412", 1, 180, 260),
  point("0412", 2, 320, -140),
  point("0412", 3, -280, -60),
];
export const points0388 = [
  point("0388", 1, 220, 200),
  point("0388", 2, 120, -300),
];
export const points0174 = [
  point("0174", 1, 150, 300),
  point("0174", 2, 320, -120),
  point("0174", 3, -200, -260),
  point("0174", 4, -320, 180),
];

export const routePlan: VisitPlan = {
  id: "plan-0388-route",
  name: "Standard test",
  tests: TESTS,
  mode: "route",
  points: [point("0388", 1, -400, -300), point("0388", 2, 420, 320)],
  route_length_m: 2400,
};
// Parts of the visit fixtures: the cells of sites 0412, 0388 and 0174, their test points in metres from the site, and the plans.
