import { create } from "zustand";

import type { Phone } from "@/lib/device/phone-schema";
import type { AppError } from "@/lib/http/problem";

import { settingsServices } from "../services";
import type {
  CachedDetails,
  DistanceUnit,
  Licence,
  NotificationPermission,
} from "../schemas/settings";
import { refreshDetails } from "./details-actions";
import { confirmSignOut } from "./sign-out-actions";

export type DetailsStatus = "loading" | "ready" | "error";
export type SignOutStep = "idle" | "confirm" | "signingOut";

export type SettingsData = {
  now: string;
  phone: Phone | null;
  details: CachedDetails | null;
  detailsStatus: DetailsStatus;
  refreshing: boolean;
  refreshError: AppError | null;
  accessChanged: boolean;
  distance: DistanceUnit;
  permission: NotificationPermission | null;
  signOutStep: SignOutStep;
  signOutError: AppError | null;
  licences: Licence[];
  openLicence: string | null;
};

type SettingsState = SettingsData & {
  load: () => Promise<void>;
  refresh: () => Promise<boolean>;
  setDistance: (distance: DistanceUnit) => Promise<boolean>;
  readPermission: () => Promise<void>;
  askPermission: () => Promise<void>;
  openNotificationSettings: () => Promise<void>;
  openSignOut: () => void;
  closeSignOut: () => void;
  signOut: () => Promise<void>;
  loadLicences: () => Promise<void>;
  showLicence: (name: string | null) => void;
};

const INITIAL: SettingsData = {
  now: "",
  phone: null,
  details: null,
  detailsStatus: "loading",
  refreshing: false,
  refreshError: null,
  accessChanged: false,
  distance: "metric",
  permission: null,
  signOutStep: "idle",
  signOutError: null,
  licences: [],
  openLicence: null,
};

const services = settingsServices;

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...INITIAL,
  load: async () => {
    const [phone, details, preferences] = await Promise.all([
      services.phone.readPhone(),
      services.details.readCachedDetails(),
      services.preferences.readPreferences(),
    ]);
    set({
      now: services.clock.now(),
      phone,
      details,
      distance: preferences.distance,
      detailsStatus: details ? "ready" : "loading",
    });
    await get().readPermission();
    if (phone.is_connected) await get().refresh();
  },
  refresh: () => refreshDetails(set, get),
  setDistance: async (distance) => {
    const previous = get().distance;
    set({ distance });
    try {
      await services.preferences.writePreferences({ distance });
      return true;
    } catch {
      set({ distance: previous });
      return false;
    }
  },
  readPermission: async () =>
    set({ permission: await services.notifications.readPermission() }),
  askPermission: async () =>
    set({ permission: await services.notifications.requestPermission() }),
  openNotificationSettings: () => services.notifications.openSystemSettings(),
  openSignOut: () => set({ signOutStep: "confirm" }),
  closeSignOut: () => {
    if (get().signOutStep === "confirm") set({ signOutStep: "idle" });
  },
  signOut: () => confirmSignOut(set),
  loadLicences: async () =>
    set({ licences: await services.licences.readLicences() }),
  showLicence: (openLicence) => set({ openLicence }),
}));

export function resetSettings(): void {
  useSettingsStore.setState(INITIAL);
}
// K9's store: phone, device details and refresh, distance, notification permission, sign-out step and licences.
