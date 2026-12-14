import { create } from "zustand";

import type { BootState, Scenario } from "./scenarios";

type ScenarioState = {
  scenario: Scenario;
  boot: BootState;
  setScenario: (scenario: Scenario) => void;
  setBoot: (boot: BootState) => void;
};

export const useScenarioStore = create<ScenarioState>((set) => ({
  scenario: "default",
  boot: "notEnrolled",
  setScenario: (scenario) => set({ scenario }),
  setBoot: (boot) => set({ boot }),
}));

export const currentScenario = (): Scenario => useScenarioStore.getState().scenario;

export const useScenario = () => useScenarioStore((state) => state.scenario);
export const useSetScenario = () => useScenarioStore((state) => state.setScenario);
export const useBoot = () => useScenarioStore((state) => state.boot);
export const useSetBoot = () => useScenarioStore((state) => state.setBoot);
// The development scenario and the phone's starting state, read by every mock service.
