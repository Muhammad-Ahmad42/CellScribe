import { useSettingsStore } from "../store/settings-store";

export const useSettingsNow = () => useSettingsStore((state) => state.now);
export const usePhone = () => useSettingsStore((state) => state.phone);
export const useIsConnected = () =>
  useSettingsStore((state) => state.phone?.is_connected ?? true);
export const useDeviceDetails = () =>
  useSettingsStore((state) => state.details);
export const useDetailsStatus = () =>
  useSettingsStore((state) => state.detailsStatus);
export const useRefreshing = () =>
  useSettingsStore((state) => state.refreshing);
export const useRefreshError = () =>
  useSettingsStore((state) => state.refreshError);
export const useAccessChanged = () =>
  useSettingsStore((state) => state.accessChanged);
export const useDistance = () => useSettingsStore((state) => state.distance);
export const usePermission = () =>
  useSettingsStore((state) => state.permission);
export const useSignOutStep = () =>
  useSettingsStore((state) => state.signOutStep);
export const useSignOutError = () =>
  useSettingsStore((state) => state.signOutError);
export const useLicences = () => useSettingsStore((state) => state.licences);
export const useOpenLicence = () =>
  useSettingsStore((state) => state.openLicence);
export const useLoadSettings = () => useSettingsStore((state) => state.load);
export const useRefreshDetails = () =>
  useSettingsStore((state) => state.refresh);
export const useSetDistance = () =>
  useSettingsStore((state) => state.setDistance);
export const useReadPermission = () =>
  useSettingsStore((state) => state.readPermission);
export const useAskPermission = () =>
  useSettingsStore((state) => state.askPermission);
export const useOpenNotificationSettings = () =>
  useSettingsStore((state) => state.openNotificationSettings);
export const useOpenSignOut = () =>
  useSettingsStore((state) => state.openSignOut);
export const useCloseSignOut = () =>
  useSettingsStore((state) => state.closeSignOut);
export const useConfirmSignOut = () =>
  useSettingsStore((state) => state.signOut);
export const useLoadLicences = () =>
  useSettingsStore((state) => state.loadLicences);
export const useShowLicence = () =>
  useSettingsStore((state) => state.showLicence);
// Selector hooks on K9's store, for its components.
