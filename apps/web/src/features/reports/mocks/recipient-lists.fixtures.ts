import type { RecipientListPage } from "../schemas/choices-schema";
import type { ListDetail } from "../schemas/recipient-list-admin-schema";
import {
  LIST_IDS,
  listFixtures,
  regulatorFixture,
} from "./recipient-list-admin.fixtures";

const rowOf = (list: ListDetail): RecipientListPage["data"][number] => ({
  id: list.id,
  name: list.name,
  audience: list.audience,
  status: list.status,
  member_count: list.member_count,
  used_by: list.used_by,
  pending_change: null,
  last_change: list.last_change,
  version: list.version,
  allowed_actions: list.allowed_actions,
  withheld_actions: list.withheld_actions,
});

const northRegion: RecipientListPage = {
  data: listFixtures.map(rowOf),
  next_cursor: null,
  total: listFixtures.length,
  withheld_actions: [],
};

const v1: RecipientListPage = {
  ...northRegion,
  data: [...northRegion.data, rowOf(regulatorFixture)],
  total: northRegion.data.length + 1,
};

export const RAN_OPTIMISATION_ID = LIST_IDS.ran;

export const recipientListsFixtures = {
  northRegion,
  empty: { ...northRegion, data: [], total: 0 },
  v1,
};
// O10's recipient lists (O10 §6): North region's three approved internal lists, none, and V1's external list, never offered.
