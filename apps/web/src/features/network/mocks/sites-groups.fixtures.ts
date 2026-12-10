import type { Group, GroupRef } from "../schemas/sites-schema";

const ref = (id: string, name: string, kind: GroupRef["kind"]): GroupRef => ({
  id,
  name,
  kind,
});

export const SITE_GROUPS = {
  central: ref("019a6f41-8d32-7e4f-8a5b-2d3e4f5a6b71", "Central", "region"),
  eastern: ref("019a6f41-8d32-7e4f-8a5b-2d3e4f5a6b72", "Eastern", "region"),
  north: ref(
    "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60",
    "North cluster",
    "cluster",
  ),
  riyadhEast: ref(
    "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a61",
    "Riyadh east",
    "cluster",
  ),
  dammamPort: ref(
    "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a62",
    "Dammam port",
    "cluster",
  ),
} as const;

const COUNTS: Readonly<Record<keyof typeof SITE_GROUPS, number>> = {
  central: 612,
  eastern: 344,
  north: 214,
  riyadhEast: 398,
  dammamPort: 344,
};

export const siteGroupsFixture: Group[] = Object.entries(SITE_GROUPS).map(
  ([key, group]) => ({
    ...group,
    cell_count: COUNTS[key as keyof typeof SITE_GROUPS],
  }),
);
// Mock only: North region's two regions and three clusters, the region and cluster filters' and the editor's options (J9 §6.1).
