import { MEMBER, type MockWorkspace, NORTH, SOUTH } from "./mock-directory";

export const LONG_NAME_MEMBER = {
  ...MEMBER,
  display_name: "Muhammad Abdulrahman Aziz Example-Lastname",
};

export const LONG_NAME_WORKSPACES: readonly MockWorkspace[] = [
  {
    ...NORTH,
    name: "North region, its coastal highway sites and the islands on the transport rings",
  },
  {
    ...SOUTH,
    name: "South region, its mountain sites and the valleys on the southern transport rings",
  },
];

const PLACES = [
  "coastal",
  "mountain",
  "desert",
  "island",
  "valley",
  "border",
  "lake",
];

export const MANY_LONG_NAME_WORKSPACES: readonly MockWorkspace[] = [
  ...LONG_NAME_WORKSPACES,
  ...PLACES.map((place, index) => ({
    id: `019a6f5${index}-7d2c-7a10-9b4e-6c1f0a8d2e${String(index).padStart(2, "0")}`,
    name: `Region ${index + 3}, its ${place} sites and the towns on their transport rings`,
    time_zone: "Asia/Riyadh",
  })),
];
// Mock only: a person and workspaces, two or nine, whose names the frame cuts short (C1 §12, O1, O2; B58).
