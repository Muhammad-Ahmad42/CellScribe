import { dataSource } from "@/lib/config/app-config";

import * as localVisits from "./visits-service.local";
import * as mockVisits from "./visits-service.mock";

export const visitsService: Pick<
  typeof mockVisits,
  "readToday" | "downloadStep" | "readVisit" | "finishVisit"
> = dataSource === "http" ? localVisits : mockVisits;

export const visitFixtures = {
  seed: mockVisits.seedVisitsMock,
  reset: mockVisits.resetVisitsMock,
};
// Picks K2 and K3's visit service: the phone's encrypted store in live mode, fixtures in mock mode, which also seed the fixture menu.
