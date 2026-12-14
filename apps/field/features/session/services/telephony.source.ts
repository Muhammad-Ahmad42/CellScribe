import { isDemoData } from "@/lib/config/app-config";

const DEVICE_VALUES = ["device", "on"];

export const deviceModules: boolean =
  !isDemoData ||
  DEVICE_VALUES.includes(process.env.EXPO_PUBLIC_DEVICE_MODULES ?? "");
// Which radio and speed-test modules run: the phone's own on live data, or on demo data when EXPO_PUBLIC_DEVICE_MODULES is "device".
