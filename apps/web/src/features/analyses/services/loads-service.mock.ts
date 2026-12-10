import { runMock } from "@/lib/mock";

import { isNorth, readNorth } from "../mocks/analyses-mock-reads";
import {
  pickFixture,
  SOURCE,
  subscribeToControls,
} from "../mocks/analyses-mock-variant";
import {
  cellsFor,
  loadFor,
  rejectsFor,
  withRoleActions,
} from "../mocks/load-health-reads";
import { loadHealthFixtures } from "../mocks/load-health.fixtures";
import { loadsFixtures } from "../mocks/loads.fixtures";
import type { LoadsService } from "./loads-service";

const { earlier, checking, notScored, running, failed, loadFailed } =
  loadsFixtures;
const BY_VARIANT = {
  earlier,
  checking,
  notScored,
  running,
  failed,
  loadFailed,
};

const SHAPES = {
  empty: loadsFixtures.none,
  partial: loadsFixtures.partial,
  stale: loadsFixtures.stale,
};

const PAGE = 25;
const offsetOf = (cursor: string | undefined) => Number(cursor ?? 0) || 0;

export const loadsService: LoadsService = {
  getLatestLoad: (workspaceId) =>
    isNorth(workspaceId)
      ? runMock(
          SOURCE,
          () => pickFixture(BY_VARIANT, loadsFixtures.referenceDay),
          SHAPES,
        )
      : runMock(SOURCE, () => structuredClone(loadsFixtures.none)),
  getLoad: (workspaceId, loadId) =>
    readNorth(
      workspaceId,
      () => withRoleActions(workspaceId, loadFor(loadId)),
      {
        partial: withRoleActions(workspaceId, loadHealthFixtures.partial),
      },
    ),
  listLoadCells: (workspaceId, loadId, options = {}) =>
    readNorth(
      workspaceId,
      () =>
        cellsFor(loadId, {
          offset: offsetOf(options.cursor),
          limit: options.limit ?? PAGE,
          find: options.find ?? "",
        }),
      {},
    ),
  listLoadRejects: (workspaceId, loadId, options = {}) =>
    readNorth(workspaceId, () =>
      rejectsFor(loadId, offsetOf(options.cursor), options.limit ?? PAGE),
    ),
  subscribe: subscribeToControls,
};
// The mock loads service: the latest load by variant, and E4's load, cells and rejected rows; other workspaces have no loads.
