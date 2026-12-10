import type { IssuePage, IssueRow } from "../lib/worklist-types";
import { BOARD_RANKED } from "./board-rows";
import { generatedRows } from "./generated-rows";
import { RUN_17_NOV } from "./issue-row-builder";

export const CHECKED_AT = "2026-11-18T05:40:00Z";

export const GROUP_R12 = {
  id: "019a6f40-2c3d-7e4f-8a50-61728394a5b6",
  name: "Ring R-12 sites",
};

const RUN_ROWS: readonly IssueRow[] = [...BOARD_RANKED, ...generatedRows()];

function page(data: readonly IssueRow[], all: readonly IssueRow[]): IssuePage {
  const count = (severity: IssueRow["severity"]) =>
    all.filter((item) => item.severity === severity).length;
  return {
    checked_at: CHECKED_AT,
    data: [...data],
    next_cursor: null,
    day: "2026-11-17",
    run_id: RUN_17_NOV,
    cell_count: 956,
    counts: {
      all: all.length,
      critical: count("critical"),
      major: count("major"),
      minor: count("minor"),
    },
    group: null,
  };
}

const groupRows = RUN_ROWS.filter((item) => item.episode_name === "R-12");

export const onePerEpisode = (rows: readonly IssueRow[]) =>
  rows.filter(
    ({ episode_name: name }, index) =>
      name === null ||
      rows.findIndex((other) => other.episode_name === name) === index,
  );

const topRows = onePerEpisode(RUN_ROWS).slice(0, 5);

export const issuePagesFixtures = {
  topFive: { ...page(topRows, RUN_ROWS), next_cursor: "5" },
  run17Nov: page(RUN_ROWS, RUN_ROWS),
  run17NovNone: page([], []),
  run17NovGroup: { ...page(groupRows, groupRows), group: GROUP_R12 },
} satisfies Record<string, IssuePage>;
// The issue list fixtures: Home's five, the run's 31 (the board's eight, then 23 seeded), none, and the group from M5's link.
