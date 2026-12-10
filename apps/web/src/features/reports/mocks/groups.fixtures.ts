import type { GroupPage } from "../schemas/choices-schema";

export const NORTH_CLUSTER_ID = "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60";

const list: GroupPage = {
  data: [
    {
      id: "019a6f41-8d32-7e4f-8a5b-2d3e4f5a6b71",
      kind: "region",
      name: "Central",
      cell_count: 318,
    },
    {
      id: NORTH_CLUSTER_ID,
      kind: "cluster",
      name: "North cluster",
      cell_count: 214,
    },
    {
      id: "019a6f42-9e43-7f50-9b6c-3e4f5a6b7c82",
      kind: "cluster",
      name: "South cluster",
      cell_count: 187,
    },
  ],
  next_cursor: null,
};

export const groupsFixtures = { list, none: { ...list, data: [] } };
// O10's groups (O10 §6): North cluster, South cluster and Central, and none.
