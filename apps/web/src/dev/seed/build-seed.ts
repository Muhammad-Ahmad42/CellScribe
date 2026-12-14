import { clockFixtures } from "@/lib/mock/clock.fixtures";

import { expected } from "./seed-expected";
import {
  memberships,
  orgAdmins,
  organisations,
  people,
  workspaces,
} from "./seed-directory";
import { columnMaps, groups, kpis, sources } from "./seed-catalogue";
import { runLoads, runs, runSteps } from "./seed-analysis";
import { invitations } from "./seed-invitations";
import { jobs } from "./seed-jobs";
import { files, health, loads } from "./seed-loads";
import type { SeedFile } from "./seed-types";

export const buildSeed = (): SeedFile => ({
  clock: clockFixtures.referenceMorning,
  organisations: organisations(),
  workspaces: workspaces(),
  people: people(),
  memberships: memberships(),
  org_admins: orgAdmins(),
  invitations: invitations(),
  jobs: jobs(),
  kpis: kpis(),
  groups: groups(),
  sources: sources(),
  column_maps: columnMaps(),
  files: files(),
  loads: loads(),
  source_health: health(),
  runs: runs(),
  run_steps: runSteps(),
  run_loads: runLoads(),
  expected: expected(),
});
// Assembles the seed file from the fixtures: the clock, the records of the tables that exist and the expected answers.
