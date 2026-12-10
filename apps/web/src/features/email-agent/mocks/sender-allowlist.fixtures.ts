import type { SenderEntry } from "../schemas/sender-entry-schema";

const ALI = { id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a77", name: "Ali Example" };

const entry = (
  serial: number,
  pattern: string,
  note: string | null,
  added_at: string,
): SenderEntry => ({
  id: `019a8d44-5e6f-7a8b-9c0d-1e2f3a4b${String(serial).padStart(4, "0")}`,
  pattern,
  kind: pattern.startsWith("@") ? "domain" : "address",
  note,
  added_by: ALI,
  added_at,
});

const northRegion: SenderEntry[] = [
  entry(
    3,
    "quality.desk@regulator.example",
    "Service quality desk",
    "2026-11-09T11:02:00Z",
  ),
  entry(2, "@operator.example", "The operator's teams", "2026-11-02T07:16:00Z"),
  entry(
    1,
    "@example.com",
    "CellScribe and company staff",
    "2026-11-02T07:15:00Z",
  ),
];

const SITES = ["north", "south", "east", "west", "core", "transport"];

function longList(): SenderEntry[] {
  const made = Array.from({ length: 57 }, (_, index) => {
    const site = SITES[index % SITES.length] ?? "core";
    const serial = 100 + index;
    const day = String(1 + (index % 8)).padStart(2, "0");
    const minute = String(index % 60).padStart(2, "0");
    return entry(
      serial,
      `oss-${site}-${serial}@operator.example`,
      index % 3 ? `OSS scheduler, ${site}` : null,
      `2026-10-${day}T06:${minute}:00Z`,
    );
  });
  return [...northRegion, ...made];
}

export const senderAllowlistFixtures = {
  northRegion,
  long: longList(),
  empty: [] as SenderEntry[],
};

export const ADDED_BY = ALI;
// Mock only: North region's allowlist (J10 §6), newest first: two domains and the regulator's desk; sixty for paging; none.
