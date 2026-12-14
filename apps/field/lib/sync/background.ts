import type { LocationObject } from "expo-location";
import { defineTask, isTaskDefined } from "expo-task-manager";

import { runSyncOnce } from "./engine/run-sync";
import { addFixes } from "./track";

export const SESSION_LOCATION_TASK = "cellscribe-session-location";

const BACKGROUND_GAP_MS = 15 * 60 * 1000;

let lastBackgroundSync = 0;

export async function syncInBackground(now: number = Date.now()) {
  if (now - lastBackgroundSync < BACKGROUND_GAP_MS) return null;
  lastBackgroundSync = now;
  return runSyncOnce({ download: false, uploads: true });
}

type LocationTaskData = { locations: LocationObject[] };

export function handleLocations(data: LocationTaskData | undefined): void {
  if (!data) return;
  addFixes(
    data.locations.map((location) => ({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy,
    })),
  );
  void syncInBackground();
}

if (!isTaskDefined(SESSION_LOCATION_TASK))
  defineTask<LocationTaskData>(
    SESSION_LOCATION_TASK,
    async ({ data, error }) => {
      if (!error) handleLocations(data);
    },
  );
// The background task while a session runs: location fixes feed the track, and uploads run at most every 15 minutes.
