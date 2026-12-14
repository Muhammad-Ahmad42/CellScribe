import {
  groupsFixtures,
  kpisFixtures,
  loadDaysFixtures,
} from "@/features/analyses/mocks/start-reads.fixtures";
import { runsFixtures } from "@/features/analyses/mocks/runs.fixtures";
import {
  JOB_RUN_ID,
  jobsFixtures,
} from "@/features/email-agent/mocks/jobs.fixtures";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION_ADMIN } from "@/lib/session/mocks/mock-directory";

import { runPage } from "./seed-analysis";
import type { SeedExpected } from "./seed-types";

export const expected = (): SeedExpected => ({
  me: {
    managerV1: meFixtures.managerV1,
    orgAdmin: meFixtures.orgAdmin,
    managerMvp: meFixtures.mvpRelease,
    orgAdminMvp: meFixtures.setupAdmin,
  },
  jobs: {
    workspace: NORTH.id,
    viewer: ORGANISATION_ADMIN.id,
    list: jobsFixtures.list,
    summary: jobsFixtures.summary,
  },
  reads: {
    workspace: NORTH.id,
    viewer: ORGANISATION_ADMIN.id,
    listKpis: kpisFixtures.catalogue,
    listGroups: groupsFixtures.list,
    listLoadDays: loadDaysFixtures.recent,
  },
  runs: {
    workspace: NORTH.id,
    viewer: ORGANISATION_ADMIN.id,
    listRuns: runPage(),
    getRun: runsFixtures.day17Nov,
    jobRunId: JOB_RUN_ID,
  },
});
// The mock answers the live reads must match: /v1/me, F4's list and summary, and E2's KPIs, groups and loaded days.
