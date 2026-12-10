import { type MockWorkspace, NORTH, SOUTH } from "./mock-directory";

const MORE_NAMES = [
  "East region",
  "West region",
  "Central region",
  "Northeast region",
  "Northwest region",
  "Southeast region",
  "Southwest region",
  "Coastal region",
  "Highlands region",
  "Lakes region",
];

const idOf = (index: number) => {
  const step = index.toString(16).padStart(2, "0");
  return `019a6f3${step.slice(-1)}-5d2c-7a10-9b4e-6c1f0a8d2e${step}`;
};

export const MANY_WORKSPACES: readonly MockWorkspace[] = [
  NORTH,
  SOUTH,
  ...MORE_NAMES.map((name, index) => ({
    id: idOf(index),
    name,
    time_zone: "Asia/Riyadh",
  })),
];
// Mock only: twelve workspaces in the export's naming style, North and South first, so O1's search form shows (P95).
