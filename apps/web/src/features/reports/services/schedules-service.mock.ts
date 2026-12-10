import { problemFixtures, runMock } from "@/lib/mock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";

import { groupsFixtures } from "../mocks/groups.fixtures";
import { recipientListsFixtures } from "../mocks/recipient-lists.fixtures";
import { MAILBOX_SOURCE, UPLOAD_SOURCE } from "../mocks/schedules.fixtures";
import { schedulesFixtures } from "../mocks/schedules.fixtures";
import { asCaller } from "../mocks/schedules-access";
import { heldPage } from "../mocks/schedules-mock-state";
import {
  createMockSchedule,
  pauseMockSchedule,
  updateMockSchedule,
} from "../mocks/schedules-mock-writes";
import {
  SCHEDULES_NO_GROUPS,
  SCHEDULES_NO_LIST,
  SCHEDULES_SOURCE,
} from "../mocks/schedules-variants";
import type { SchedulesService } from "./schedules-service";

const failsWhenPartial = () => {
  if (scenarioFor(SCHEDULES_SOURCE) === "partial") {
    throw structuredClone(problemFixtures.unavailable);
  }
};

export const schedulesService: SchedulesService = {
  list: (workspaceId) =>
    runMock(
      SCHEDULES_SOURCE,
      () => asCaller(workspaceId, heldPage(workspaceId, "schedules")),
      { empty: asCaller(workspaceId, schedulesFixtures.empty) },
    ),
  create: (workspaceId, body, options) =>
    runMock(SCHEDULES_SOURCE, () =>
      createMockSchedule(workspaceId, body, options.idempotencyKey),
    ),
  update: (workspaceId, scheduleId, body, options) =>
    runMock(SCHEDULES_SOURCE, () =>
      updateMockSchedule(workspaceId, scheduleId, body, options.ifMatch),
    ),
  setPaused: (workspaceId, scheduleId, paused, options) =>
    runMock(SCHEDULES_SOURCE, () =>
      pauseMockSchedule(workspaceId, scheduleId, paused, options.ifMatch),
    ),
  listSources: () =>
    runMock(SCHEDULES_SOURCE, () => {
      failsWhenPartial();
      return [MAILBOX_SOURCE, UPLOAD_SOURCE];
    }),
  listGroups: () =>
    runMock(
      SCHEDULES_SOURCE,
      () => {
        failsWhenPartial();
        const none = variantFor(SCHEDULES_SOURCE) === SCHEDULES_NO_GROUPS;
        return structuredClone(
          none ? groupsFixtures.none : groupsFixtures.list,
        );
      },
      { empty: groupsFixtures.none },
    ),
  listLists: () =>
    runMock(
      SCHEDULES_SOURCE,
      () => {
        failsWhenPartial();
        const none = variantFor(SCHEDULES_SOURCE) === SCHEDULES_NO_LIST;
        return structuredClone(
          none
            ? recipientListsFixtures.empty
            : recipientListsFixtures.northRegion,
        );
      },
      { empty: recipientListsFixtures.empty },
    ),
};
// The mock schedules service: the held schedules as the caller may act on them, the writes, and the form's choices, failing when partial.
