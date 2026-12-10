import type { RecipientListPage } from "../schemas/choices-schema";

const lists = [
  ["019a6f50-1a2b-7c3d-8e4f-5a6b7c8d9e01", "Optimisation team"],
  ["019a6f50-2b3c-7d4e-9f50-6b7c8d9e0f12", "RAN optimisation"],
  ["019a6f50-3c4d-7e5f-a061-7c8d9e0f1a23", "Transport team"],
] as const;

const northRegion: RecipientListPage = {
  data: lists.map(([id, name]) => ({
    id,
    name,
    audience: "internal",
    status: "approved",
  })),
  next_cursor: null,
};

const v1: RecipientListPage = {
  ...northRegion,
  data: [
    ...northRegion.data,
    {
      id: "019a6f50-4d5e-7f60-b172-8d9e0f1a2b34",
      name: "Regulator desk",
      audience: "external",
      status: "approved",
    },
  ],
};

export const RAN_OPTIMISATION_ID = lists[1][0];

export const recipientListsFixtures = {
  northRegion,
  empty: { ...northRegion, data: [] },
  v1,
};
// O10's recipient lists (O10 §6): North region's three approved internal lists, none, and V1's external list, never offered.
