import type { StoreApi } from "zustand";

import { reportProblem } from "@/lib/session/session-store";

import { settingsServices } from "../services";
import type { SettingsData } from "./settings-store";

type Set = StoreApi<SettingsData>["setState"];
type Get = () => SettingsData;

const FORBIDDEN = "/problems/forbidden";

export async function refreshDetails(set: Set, get: Get): Promise<boolean> {
  if (get().refreshing) return false;
  set({ refreshing: true });
  try {
    const details = await settingsServices.details.readDeviceDetails();
    set({
      details,
      detailsStatus: "ready",
      refreshing: false,
      refreshError: null,
      accessChanged: false,
    });
    return true;
  } catch (error) {
    const problem = reportProblem(error);
    const accessChanged = problem.type === FORBIDDEN;
    set({
      refreshing: false,
      accessChanged,
      refreshError: accessChanged ? null : problem,
      detailsStatus: get().details ? "ready" : "error",
    });
    return false;
  }
}
// Refreshes the device details: values update in place; a 403 marks changed access; other failures keep the cache.
