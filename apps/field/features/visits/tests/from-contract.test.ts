import { toPhoneVisit } from "../lib/from-contract";

const contractVisit = {
  id: "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e02",
  day: "2026-11-18",
  due_at: "2026-11-18T06:30:00Z",
  finished_at: null,
  site: { code: "0412", lat: 24.7, lon: 46.66 },
  cells: [
    {
      id: 4182,
      name: "NR_0412_2",
      sector: 2,
      band: "n78",
      pci: 226,
      azimuth_deg: 120,
      lat: null,
      lon: null,
      open_issue: null,
    },
  ],
  kind: "issue",
  reason: "Open issue on NR_0412_2",
  complaint: null,
  change: null,
  test_plan: { id: "plan-1", name: "Standard test" },
  tests: ["download", "upload"],
  where: "points",
  point_count: 1,
  points: [
    { id: "p1", number: 1, label: "Point 1", lat: 1, lon: 2, radius_m: 25 },
  ],
  route: null,
  state: "assigned",
  assignee: null,
  sessions: [],
  version: 2,
  allowed_actions: ["record", "finish"],
  withheld_actions: [],
};

describe("K2 and K3's downloaded visit (7.3)", () => {
  it("maps the contract's Visit to the phone's", () => {
    const visit = toPhoneVisit(contractVisit);
    expect(visit?.cells[0]?.id).toBe("4182");
    expect(visit?.plan).toEqual(
      expect.objectContaining({ id: "plan-1", mode: "points" }),
    );
    expect(visit?.plan?.points[0]?.label).toBe("Point 1");
    expect(visit?.allowed_actions).toEqual(["record", "finish"]);
  });

  it("drops a row that is neither shape", () => {
    expect(toPhoneVisit({ id: "x" })).toBeNull();
  });
});
// Tests the mapping of a downloaded contract Visit to the phone's Visit for K2 and K3.
