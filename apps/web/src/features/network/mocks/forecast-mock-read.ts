import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type {
  ForecastFilters,
  ForecastPage,
  ForecastWithheld,
} from "../schemas/forecast-schema";
import { groupRefOf, groupsNorth } from "./forecast-groups.fixtures";
import type { ForecastVariant } from "./forecast-variants";
import { forecastsFixtures } from "./forecasts.fixtures";

const PAGE_SIZE = 50;

const PAGES: Partial<Record<ForecastVariant, ForecastPage>> = {
  forecastsDailyOnly: forecastsFixtures.forecastsDailyOnly,
  forecastsStale: forecastsFixtures.forecastsStale,
  forecastsNotEnoughHistory: forecastsFixtures.forecastsNotEnoughHistory,
};

export const pageFor = (variant: ForecastVariant | null) =>
  (variant && PAGES[variant]) || forecastsFixtures.forecastsNorth;

function cellPageWithheld(variant: ForecastVariant | null) {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  const held = role ? capabilitiesOf(role, release, "workspace") : [];
  return (
    variant === "forecastsCellPageWithheld" || !held.includes("cells.read")
  );
}

function withheld(variant: ForecastVariant | null): ForecastWithheld[] {
  if (!cellPageWithheld(variant)) return [];
  const roles = CAPABILITY_GRANTS["cells.read"].roles
    .filter((code) => code !== "WA" && code !== "MG" && code !== "RV")
    .map((code) => ROLE_DISPLAY[code]);
  return [
    {
      action: "open_cell",
      code: "missing_capability",
      reason: "Engineers and viewers can open cell pages.",
      required_roles: roles,
    },
  ];
}

export function readForecasts(
  page: ForecastPage,
  filters: ForecastFilters,
  variant: ForecastVariant | null,
): ForecastPage {
  const group = groupsNorth.data.find((each) => each.id === filters.group);
  const rows = group
    ? page.data.filter((row) => row.cell.groups.some((g) => g.id === group.id))
    : page.data;
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  return structuredClone({
    ...page,
    data: rows.slice(from, to),
    next_cursor: to < rows.length ? String(to) : null,
    total: rows.length,
    group: group ? groupRefOf(group) : null,
    withheld_actions: withheld(variant),
  });
}
// Mock only: D8's page as the API cuts it: the variant's rows by group, 50 a page, "Open cell page" withheld without cells.read.
