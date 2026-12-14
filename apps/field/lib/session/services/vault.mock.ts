import { currentScenario, useScenarioStore } from "@/lib/mock/scenario-store";

import { deviceSessionFixtures } from "../mocks/device-session.fixtures";
import type { VaultContents } from "../session-schema";

const EMPTY: VaultContents = {
  server: null,
  deviceToken: null,
  session: null,
  notice: null,
};

let written: VaultContents | null = null;

function bootContents(): VaultContents {
  const scenario = currentScenario();
  if (scenario === "revoked")
    return { ...EMPTY, notice: deviceSessionFixtures.revoked };
  if (scenario === "signedOut")
    return { ...EMPTY, notice: deviceSessionFixtures.signedOut };
  const enrolledBoot =
    useScenarioStore.getState().boot === "enrolled" ||
    scenario === "deviceExpired";
  if (!enrolledBoot) return EMPTY;
  const session =
    scenario === "tooOld"
      ? deviceSessionFixtures.tooOld
      : deviceSessionFixtures.enrolled;
  return { ...EMPTY, deviceToken: deviceSessionFixtures.deviceToken, session };
}

export async function readVault(): Promise<VaultContents> {
  return written ?? bootContents();
}

export async function writeVault(
  contents: Partial<VaultContents>,
): Promise<void> {
  written = { ...(written ?? bootContents()), ...contents };
}

export async function clearVault(
  notice: VaultContents["notice"],
): Promise<void> {
  written = { ...EMPTY, notice };
}

export function resetMockVault(): void {
  written = null;
}
// The vault in memory, for mock data: what the phone holds at start follows the scenario menu. The SecureStore vault is 7.2's.
