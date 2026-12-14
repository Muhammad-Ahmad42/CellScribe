import { currentScenario } from "@/lib/mock/scenario-store";

import { phoneFixtures } from "../mocks/phone.fixtures";
import type { Phone } from "../phone-schema";

export async function readPhone(): Promise<Phone> {
  const scenario = currentScenario();
  if (scenario === "noScreenLock") return phoneFixtures.noScreenLock;
  if (scenario === "offline") return phoneFixtures.offline;
  return phoneFixtures.pixel8;
}
// The phone's own facts on mock data, following the scenario menu; the live version reads the phone itself.
