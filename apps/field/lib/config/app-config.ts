import Constants from "expo-constants";

import appJson from "../../app.json";

export type DataSource = "mock" | "http";

const LIVE_VALUES = ["http", "live"];

export const dataSource: DataSource = LIVE_VALUES.includes(
  process.env.EXPO_PUBLIC_DATA_SOURCE ?? "",
)
  ? "http"
  : "mock";

export const isDemoData = dataSource === "mock";

export const APP_SCHEME: string = appJson.expo.scheme;

export const appVersion: string =
  Constants.expoConfig?.version ?? appJson.expo.version;

export const defaultServer: string | null =
  process.env.EXPO_PUBLIC_DEFAULT_SERVER ?? "https://api.example.com";

export function isVersionBelow(version: string, floor: string): boolean {
  const left = version.split(".").map(Number);
  const right = floor.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return false;
}
// The build's settings: mock or live data ("http" or "live"), the app's scheme and version, the default server, and the version comparison.
